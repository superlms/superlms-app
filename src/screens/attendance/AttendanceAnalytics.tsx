import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import moment from 'moment';
import { CommonActions } from '@react-navigation/native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh } from '../../hooks/useRefresh';
import { FONT_HEADING } from '../../utils/appFont';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { AttendanceHeader, figureTiles } from './attendanceLook';
import { getMyAttendance } from '../../api/attendanceApi';

/**
 * The academic year so far: one percentage, the totals, then each month with
 * its bar — a month opens onto its attendance on the Attendance screen. In the
 * sign-in screens' look, as Attendance itself is.
 *
 * A screen of its own on the stack rather than a Modal: an Android Modal is
 * its own window, and the status bar changed colour whenever it opened.
 */

const TITLE = 'Attendance Analytics';

// The academic year's months so far, newest first. It starts in April, so the
// last is April.
const sessionMonthKeys = (): string[] => {
  const now = moment();
  const startYear = now.month() >= 3 ? now.year() : now.year() - 1;
  const start = moment({ year: startYear, month: 3, day: 1 });
  const count = now.diff(start, 'months') + 1;
  return Array.from({ length: count }, (_, i) => now.clone().subtract(i, 'month').format('YYYY-MM'));
};

// Same banding as the performance screen.
const bandFor = (pct: number): string => {
  if (pct >= 90) return 'Outstanding';
  if (pct >= 75) return 'Excellent';
  if (pct >= 60) return 'Good';
  if (pct >= 45) return 'Average';
  return 'Needs improvement';
};

// Below three quarters is the point at which a month is worth looking at.
const LOW = 75;

const Bar = ({ pct, low }: { pct: number; low: boolean }) => (
  <View style={s.barBg}>
    <View
      style={[
        s.barFill,
        { width: `${Math.max(2, Math.min(pct, 100))}%` as any },
        low && s.barFillLow,
      ]}
    />
  </View>
);

interface MonthAnalytics {
  key: string;
  label: string;
  workDays: number;
  presentDays: number;
  absentDays: number;
  holidayDays: number;
  pct: number;
  /** The month's first day marked present or absent, if any. */
  firstMarked: string | null;
}

// ── Loading ──────────────────────────────────────────────────────────────────
// The page as it will be: the card of the year's figures, then a row per month.
const AnalyticsSkeleton = ({ months, range }: { months: number; range: boolean }) => {
  const n = Math.max(months, 1);
  return (
    <View style={s.scroll}>
      <View style={s.card}>
        <Skeleton width={130} height={11} />
        <View style={s.pctRow}>
          <Skeleton width={92} height={40} />
          <View style={s.skLines}>
            <Skeleton width={90} height={14} />
            <Skeleton width={140} height={12} />
          </View>
        </View>
        <Skeleton width="100%" height={8} radius={4} />
        <View style={s.stats}>
          {[0, 1, 2, 3].map(i => (
            <View key={i} style={[s.stat, s.skStat]}>
              <Skeleton width={26} height={20} />
              <Skeleton width={46} height={11} />
            </View>
          ))}
        </View>
        {range && (
          <View style={s.skRange}>
            <Skeleton width="60%" height={12} />
          </View>
        )}
      </View>

      <View style={s.card}>
        <Skeleton width={120} height={15} />
        {Array.from({ length: n }, (_, i) => (
          <View key={i} style={[s.monthRow, i < n - 1 && s.monthDivider]}>
            <View style={s.monthBody}>
              <View style={s.monthLine}>
                <Skeleton width={74} height={14} />
                <Skeleton width={34} height={14} />
              </View>
              <Skeleton width="100%" height={6} radius={3} />
              <Skeleton width="58%" height={12} />
            </View>
            <Skeleton width={10} height={14} />
          </View>
        ))}
      </View>
    </View>
  );
};

const AttendanceAnalyticsScreen = ({ navigation, route }: any) => {
  // The Attendance screen this came from, told which month was tapped.
  const returnKey: string | undefined = route?.params?.returnKey;

  const [loading, setLoading] = useState(true);
  const [months, setMonths] = useState<MonthAnalytics[]>([]);

  const load = useCallback(async () => {
    const keys = sessionMonthKeys();
    const results = await Promise.all(keys.map(k => getMyAttendance(k).catch(() => null)));
    setMonths(
      results.map((r, idx) => {
        const key = keys[idx];
        const sum = r?.summary;
        const holidayDays = r ? r.days.filter(d => d.status === 'holiday').length : 0;
        const workDays = sum?.working_days ?? 0;
        const presentDays = sum?.present_days ?? 0;
        const absentDays = sum?.absent_days ?? 0;
        // Holidays don't count — Sundays come back as holidays unmarked.
        const firstMarked =
          r?.days
            .filter(d => d.status === 'present' || d.status === 'absent')
            .map(d => d.date)
            .sort()[0] ?? null;
        return {
          key,
          label: moment(key, 'YYYY-MM').format('MMM YYYY'),
          workDays,
          presentDays,
          absentDays,
          holidayDays,
          pct: workDays > 0 ? Math.round((presentDays / workDays) * 100) : 0,
          firstMarked,
        };
      }),
    );
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  // The skeleton stands in while a pull to refresh runs.
  const { refreshing, onRefresh } = useRefresh(load);

  // A month tapped: back to Attendance, showing that month.
  const openMonth = (key: string) => {
    if (returnKey) {
      navigation.dispatch({ ...CommonActions.setParams({ month: key, monthAt: Date.now() }), source: returnKey });
    }
    navigation.goBack();
  };

  const overall = months.reduce(
    (acc, m) => ({
      workDays: acc.workDays + m.workDays,
      presentDays: acc.presentDays + m.presentDays,
      absentDays: acc.absentDays + m.absentDays,
      holidayDays: acc.holidayDays + m.holidayDays,
    }),
    { workDays: 0, presentDays: 0, absentDays: 0, holidayDays: 0 },
  );
  const overallPct =
    overall.workDays > 0 ? Math.round((overall.presentDays / overall.workDays) * 100) : 0;

  const tiles = figureTiles({
    working: overall.workDays,
    present: overall.presentDays,
    absent: overall.absentDays,
    holiday: overall.holidayDays,
  });

  // A month the year has not reached yet has nothing to say.
  const recorded = months.filter(m => m.workDays > 0);

  // The span the figures cover: from the first day attendance was marked this
  // year, up to today.
  const firstMarked = months
    .map(m => m.firstMarked)
    .filter((d): d is string => !!d)
    .sort()[0];

  return (
    <SitePage>
      <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />

      {loading || refreshing ? (
        // A row per month there was, or per month of the year before the first load.
        <AnalyticsSkeleton
          months={months.length > 0 ? recorded.length : sessionMonthKeys().length}
          range={months.length === 0 || !!firstMarked}
        />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.scroll}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* The year so far */}
          <View style={s.card}>
            <Text style={s.kicker}>THIS ACADEMIC YEAR</Text>
            <View style={s.pctRow}>
              <Text style={s.pct}>{overallPct}%</Text>
              <View style={s.fill}>
                {/* With nothing marked yet there is nothing to grade. */}
                <Text style={s.band}>{overall.workDays > 0 ? bandFor(overallPct) : 'Nothing marked yet'}</Text>
                <Text style={s.sub}>
                  {overall.presentDays} of {overall.workDays} working days
                </Text>
              </View>
            </View>
            <View style={[s.barBg, s.barYear]}>
              <View style={[s.barFill, { width: `${Math.min(overallPct, 100)}%` }]} />
            </View>
            <View style={s.stats}>
              {tiles.map(x => (
                <View key={x.label} style={[s.stat, { backgroundColor: x.fill }]}>
                  <Text style={[s.statValue, { color: x.ink }]}>{x.value}</Text>
                  <Text style={s.statLabel} numberOfLines={1}>
                    {x.label}
                  </Text>
                </View>
              ))}
            </View>
            {!!firstMarked && (
              <Text style={s.range}>
                From <Text style={s.rangeDate}>{moment(firstMarked).format('D MMM YYYY')}</Text> to{' '}
                <Text style={s.rangeDate}>{moment().format('D MMM YYYY')}</Text>
              </Text>
            )}
          </View>

          {/* Month by month — each opens onto that month's attendance */}
          <View style={s.card}>
            <Text style={s.sectionTitle}>Month by month</Text>

            {recorded.length === 0 ? (
              <DocNoData
                icon="clipboard-outline"
                title="Nothing recorded yet"
                subtitle="Months appear here once attendance has been marked."
              />
            ) : (
              recorded.map((m, i) => {
                const low = m.pct < LOW;
                return (
                  <TouchableOpacity
                    key={m.key}
                    style={[s.monthRow, i < recorded.length - 1 && s.monthDivider]}
                    activeOpacity={0.6}
                    onPress={() => openMonth(m.key)}
                  >
                    <View style={s.monthBody}>
                      <View style={s.monthLine}>
                        <Text style={s.monthLabel}>{m.label}</Text>
                        <Text style={[s.monthPct, low && s.monthPctLow]}>{m.pct}%</Text>
                      </View>
                      <Bar pct={m.pct} low={low} />
                      <Text style={s.monthMeta}>
                        {m.presentDays} present · {m.absentDays} absent · {m.workDays} working
                      </Text>
                    </View>
                    <VectorIcon
                      iconSet="Ionicons"
                      iconName="chevron-forward"
                      size={14}
                      color={SITE.hint}
                    />
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </ScrollView>
      )}
    </SitePage>
  );
};

export default AttendanceAnalyticsScreen;

const s = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32, gap: 14 },

  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },

  // The year so far
  kicker: { fontSize: 11, fontWeight: '600', letterSpacing: 0.8, color: SITE.muted },
  pctRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6, marginBottom: 12 },
  pct: { fontFamily: FONT_HEADING, fontSize: 38, lineHeight: 46, fontWeight: '800', letterSpacing: -1.2, color: SITE.teal },
  band: { fontSize: 14, fontWeight: '600', color: SITE.ink },
  sub: { marginTop: 1, fontSize: 12.5, color: SITE.muted },
  stats: { flexDirection: 'row', gap: 8, marginTop: 14 },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 10, borderRadius: 14 },
  statValue: { fontFamily: FONT_HEADING, fontSize: 19, lineHeight: 24, fontWeight: '800', letterSpacing: -0.4 },
  statLabel: { fontSize: 11.5, color: SITE.muted },
  range: { marginTop: 14, fontSize: 12.5, color: SITE.muted },
  rangeDate: { fontWeight: '600', color: SITE.ink },

  // Month by month — rows on hairlines, each with its arrow
  sectionTitle: { fontFamily: FONT_HEADING, fontSize: 16, fontWeight: '700', letterSpacing: -0.3, color: SITE.ink },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  monthDivider: { borderBottomWidth: 1, borderBottomColor: '#edf2f0' },
  monthBody: { flex: 1, gap: 7 },
  monthLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  monthLabel: { flex: 1, fontSize: 14, fontWeight: '500', color: SITE.ink },
  monthPct: { fontSize: 14, fontWeight: '700', color: SITE.teal700 },
  monthPctLow: { color: '#d02c4c' },
  monthMeta: { fontSize: 12, color: SITE.muted },

  barBg: { height: 6, borderRadius: 4, overflow: 'hidden', backgroundColor: SITE.teal100 },
  barYear: { height: 8 },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: SITE.teal },
  barFillLow: { backgroundColor: '#f0506e' },

  // Loading
  skLines: { gap: 7 },
  skStat: { backgroundColor: '#f4f7f6' },
  skRange: { marginTop: 14 },
});
