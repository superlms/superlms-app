import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import moment from 'moment';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { BarSpace } from '../../components/FloatingBar';
import { FONT_HEADING } from '../../utils/appFont';
import { SITE, SitePage } from '../more/siteLook';
import { AttendanceHeader, figureTiles } from './attendanceLook';
import { LEGEND, STATUS_META, type AttendanceStatus } from './attendanceTypes';
import { WEEK_LABELS, chunkWeeks } from '../calendar/calendarTypes';
import MonthYearPicker from '../calendar/MonthYearPicker';
import {
  getMyAttendance,
  attendanceErrorMessage,
  type MyAttendance,
  type MyAttendanceDay,
  type MyAttendanceStatus,
} from '../../api/attendanceApi';

/**
 * A student's month of attendance, in the sign-in screens' look (user's ask of
 * 2026-12-28): the white page with its soft teal and olive glow, their round
 * back button, headings in the website's display face, teal accents — the month
 * and its calendar in one white card, its figures in another, and at a school
 * on biometric attendance each day with its punch time in a third.
 */
const TITLE = 'Attendance';

// A day's circle.
const DAY = 36;

// The statuses in the website's colours: the number, and the tint behind it.
const TONE: Record<AttendanceStatus, { ink: string; fill: string | null }> = {
  present: { ink: SITE.teal700, fill: SITE.teal100 },
  absent: { ink: '#d02c4c', fill: '#fde8ec' },
  leave: { ink: '#a15c07', fill: '#fdf0d5' },
  holiday: { ink: SITE.muted, fill: '#f1f4f3' },
  not_marked: { ink: SITE.text, fill: null },
  upcoming: { ink: SITE.hint, fill: null },
};
const HALF_DAY = { label: 'Half day', ink: '#a15c07', fill: '#fdf0d5' };

// "07:52" from the server, as a clock says it.
const punchAt = (hm: string) => moment(hm, 'HH:mm').format('h:mm A');

// The month as weeks starting on Monday, with null for the neighbouring
// months' days.
const monthWeeks = (month: moment.Moment) => {
  const start = month.clone().startOf('month');
  const end = month.clone().endOf('month');
  const offset = (start.day() + 6) % 7;
  const days: (string | null)[] = Array(offset).fill(null);
  for (let d = start.clone(); d.isSameOrBefore(end); d.add(1, 'day')) {
    days.push(d.format('YYYY-MM-DD'));
  }
  while (days.length % 7 !== 0) days.push(null);
  return chunkWeeks(days);
};

// ── The month's name (tap to choose another) and the arrows beside it ────────
const MonthHead = ({ month, onPick, onShift }: { month: moment.Moment; onPick: () => void; onShift: (delta: number) => void }) => (
  <View style={s.monthHead}>
    <TouchableOpacity
      style={s.monthName}
      activeOpacity={0.6}
      onPress={onPick}
      accessibilityRole="button"
      accessibilityLabel={`${month.format('MMMM YYYY')}, choose a month`}
    >
      <Text style={s.monthText} numberOfLines={1}>
        {month.format('MMMM YYYY')}
      </Text>
      <VectorIcon iconSet="Ionicons" iconName="chevron-down" size={15} color={SITE.muted} />
    </TouchableOpacity>
    <TouchableOpacity style={s.monthArrow} activeOpacity={0.6} hitSlop={4} onPress={() => onShift(-1)} accessibilityRole="button" accessibilityLabel="Previous month">
      <VectorIcon iconSet="Ionicons" iconName="chevron-back" size={17} color={SITE.teal700} />
    </TouchableOpacity>
    <TouchableOpacity style={s.monthArrow} activeOpacity={0.6} hitSlop={4} onPress={() => onShift(1)} accessibilityRole="button" accessibilityLabel="Next month">
      <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={17} color={SITE.teal700} />
    </TouchableOpacity>
  </View>
);

// ── One day of the list: its date, when it was punched, and its status ───────
const DayRow = ({ day, status, last }: { day: MyAttendanceDay; status: AttendanceStatus; last: boolean }) => {
  const look = day.half_day && status === 'absent' ? HALF_DAY : { ...TONE[status], label: STATUS_META[status].label };
  return (
    <View style={[s.dayRow, !last && s.dayRule]}>
      <View style={s.dayBody}>
        <Text style={s.dayDate}>{moment(day.date).format('ddd, D MMM')}</Text>
        <View style={s.punchLine}>
          {!!day.punch_time && <VectorIcon iconSet="Ionicons" iconName="time-outline" size={13} color={SITE.teal700} />}
          <Text style={s.punchText}>{day.punch_time ? `Punched at ${punchAt(day.punch_time)}` : 'No punch'}</Text>
        </View>
      </View>
      <View style={[s.status, { backgroundColor: look.fill ?? '#f1f4f3' }]}>
        <Text style={[s.statusText, { color: look.ink }]}>{look.label}</Text>
      </View>
    </View>
  );
};

// ── The month, with each day wearing its status ──────────────────────────────
// Weeks start on Monday. A recorded day carries a soft tint behind its number;
// today is ringed, and the day being read is filled in teal.
const AttendanceGrid = ({
  month,
  statusFor,
  selected,
  onSelectDate,
}: {
  month: moment.Moment;
  statusFor: (iso: string) => AttendanceStatus;
  selected: string | null;
  onSelectDate: (iso: string) => void;
}) => {
  const today = moment().format('YYYY-MM-DD');
  const weeks = useMemo(() => monthWeeks(month), [month]);

  return (
    <View>
      <View style={s.weekRow}>
        {WEEK_LABELS.map((l, i) => (
          <View key={i} style={s.cell}>
            <Text style={s.weekLabel}>{l}</Text>
          </View>
        ))}
      </View>

      {weeks.map((week, wi) => (
        <View key={wi} style={s.weekRow}>
          {week.map((iso, di) => {
            if (!iso) return <View key={`e${wi}${di}`} style={s.cell} />;

            const status = statusFor(iso);
            const tone = TONE[status];
            const isToday = iso === today;
            const ahead = iso > today && status === 'not_marked';
            const isSelected = iso === selected;

            return (
              <TouchableOpacity
                key={iso}
                style={s.cell}
                activeOpacity={0.6}
                onPress={() => onSelectDate(iso)}
              >
                <View
                  style={[
                    s.dayInner,
                    !!tone.fill && { backgroundColor: tone.fill },
                    isToday && s.dayToday,
                    isSelected && s.daySelected,
                  ]}
                >
                  <Text
                    style={[
                      s.dayNum,
                      { color: ahead ? SITE.hint : tone.ink },
                      isToday && s.dayNumToday,
                      isSelected && s.dayNumSelected,
                    ]}
                  >
                    {moment(iso).date()}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
};

// ── Loading ──────────────────────────────────────────────────────────────────
// The page as it will be, for the month being loaded: the calendar's card with a
// circle on each of its days, in its real weeks, then the card of figures.
const AttendanceSkeleton = ({ month, legendCount, head }: { month: moment.Moment; legendCount: number; head: React.ReactNode }) => {
  const weeks = useMemo(() => monthWeeks(month), [month]);

  return (
    <View style={s.scroll}>
      <View style={s.card}>
        {head}
        <View style={s.weekRow}>
          {WEEK_LABELS.map((_, i) => (
            <View key={i} style={[s.cell, s.skWeekLabel]}>
              <Skeleton width={12} height={10} />
            </View>
          ))}
        </View>
        {weeks.map((week, wi) => (
          <View key={wi} style={s.weekRow}>
            {week.map((iso, di) => (
              <View key={di} style={s.cell}>
                {iso ? <Skeleton width={DAY} height={DAY} radius={DAY / 2} /> : <View style={s.skEmptyDay} />}
              </View>
            ))}
          </View>
        ))}
        <View style={s.foot}>
          {Array.from({ length: legendCount }, (_, i) => (
            <Skeleton key={i} width={58} height={12} />
          ))}
        </View>
      </View>

      <View style={[s.card, s.figures]}>
        <View style={s.pctRow}>
          <View style={s.pctText}>
            <Skeleton width={140} height={15} />
            <Skeleton width={110} height={12} />
          </View>
          <Skeleton width={78} height={30} />
        </View>
        <Skeleton width="100%" height={8} radius={4} />
        <View style={s.stats}>
          {[0, 1, 2, 3].map(i => (
            <View key={i} style={[s.stat, i > 0 && s.statRule]}>
              <Skeleton width={26} height={20} />
              <Skeleton width={46} height={11} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

const AttendanceScreen = ({ navigation, route }: any) => {
  const [currentMonth, setCurrentMonth] = useState(moment());
  const [pickerVisible, setPickerVisible] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resp, setResp] = useState<MyAttendance | null>(null);

  const monthKey = currentMonth.format('YYYY-MM');

  // Only the latest request lands — paging quickly, or a quiet refresh racing
  // a new month, never shows an older answer.
  const requestRef = useRef(0);
  const load = useCallback(
    async (quiet = false) => {
      const id = ++requestRef.current;
      if (!quiet) setLoading(true);
      setError(null);
      try {
        const next = await getMyAttendance(monthKey);
        if (id === requestRef.current) setResp(next);
      } catch (e: any) {
        console.log('[getMyAttendance] ❌', e?.response?.status, e?.message);
        if (id === requestRef.current) {
          setError(attendanceErrorMessage(e));
          setResp(null);
        }
      } finally {
        if (id === requestRef.current) setLoading(false);
      }
    },
    [monthKey],
  );

  // Each month loads when it is shown, the first one included.
  useEffect(() => {
    load();
  }, [load]);

  // Coming back to the screen refreshes the month quietly, without blanking it.
  const focusedOnce = useRef(false);
  useFocusLoad(() => {
    if (!focusedOnce.current) {
      focusedOnce.current = true;
      return;
    }
    load(true);
  });

  // The skeleton stands in while a pull to refresh runs.
  const { refreshing, onRefresh } = useRefresh(() => load(true));

  // Back from Analytics with a month tapped: show that month.
  const pickedMonth: string | undefined = route?.params?.month;
  const pickedAt: number | undefined = route?.params?.monthAt;
  useEffect(() => {
    if (!pickedMonth || !pickedAt) return;
    setSelected(null);
    setCurrentMonth(moment(pickedMonth, 'YYYY-MM'));
  }, [pickedMonth, pickedAt]);

  const openAnalytics = () =>
    navigation.navigate('AttendanceAnalytics', { returnKey: route?.key });

  // date → status, for a quick lookup from the grid.
  const statusByDate = useMemo(() => {
    const map: Record<string, MyAttendanceStatus> = {};
    resp?.days?.forEach(d => {
      map[d.date] = d.status;
    });
    return map;
  }, [resp]);

  // Sundays are always a holiday, whatever was recorded against them.
  const statusFor = useCallback(
    (iso: string): AttendanceStatus => {
      if (moment(iso, 'YYYY-MM-DD').day() === 0) return 'holiday';
      return (statusByDate[iso] ?? 'not_marked') as AttendanceStatus;
    },
    [statusByDate],
  );

  const summary = resp?.summary;
  const presentDays = summary?.present_days ?? 0;
  const absentDays = summary?.absent_days ?? 0;
  const workDays = summary?.working_days ?? 0;
  const holidayDays =
    summary?.holiday_days ?? Math.max(0, (summary?.total_days ?? 0) - workDays);
  const presentPct = summary ? Number(summary.present_percentage ?? 0).toFixed(1) : '0.0';

  // The bar under the percentage: never past its ends.
  const barWidth = `${Math.min(100, Math.max(0, Number(presentPct) || 0))}%` as const;

  const stats = figureTiles({ working: workDays, present: presentDays, absent: absentDays, holiday: holidayDays });

  // Every day so far of a biometric school's month, the latest first.
  const punchDays = useMemo(
    () => (resp?.biometric ? resp.days.filter(d => d.date <= moment().format('YYYY-MM-DD')).reverse() : []),
    [resp],
  );

  // What the tints mean: present, absent and holiday always, leave only in a
  // month that has one.
  const legend = useMemo(() => {
    const present = new Set<AttendanceStatus>();
    const days = currentMonth.daysInMonth();
    for (let d = 1; d <= days; d++) {
      present.add(statusFor(`${monthKey}-${String(d).padStart(2, '0')}`));
    }
    return LEGEND.filter(k => k !== 'leave' || present.has(k));
  }, [currentMonth, monthKey, statusFor]);

  // Paging to another month drops a selection that no longer belongs to it.
  const shiftMonth = (delta: number) => {
    setSelected(null);
    setCurrentMonth(m => m.clone().add(delta, 'month'));
  };

  const head = <MonthHead month={currentMonth} onPick={() => setPickerVisible(true)} onShift={shiftMonth} />;

  return (
    <SitePage>
      <AttendanceHeader
        title={TITLE}
        onBack={() => navigation.goBack()}
        right={{ icon: 'stats-chart', label: 'Attendance analytics', onPress: openAnalytics }}
      />

      {loading || refreshing ? (
        <AttendanceSkeleton month={currentMonth} legendCount={legend.length || 3} head={head} />
      ) : error ? (
        <View style={s.scroll}>
          <View style={s.card}>{head}</View>
          <View style={s.centeredBox}>
            <VectorIcon iconSet="Ionicons" iconName="cloud-offline-outline" size={32} color={SITE.hint} />
            <Text style={s.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => load()} hitSlop={10}>
              <Text style={s.linkText}>Try again</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.scroll}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <View style={s.card}>
            {head}
            <AttendanceGrid
              month={currentMonth}
              statusFor={statusFor}
              selected={selected}
              onSelectDate={iso => setSelected(prev => (prev === iso ? null : iso))}
            />

            {/* The day being read, or what the tints mean */}
            <View style={s.foot}>
              {selected ? (
                <>
                  <Text style={s.readout}>{moment(selected).format('dddd, D MMMM')}</Text>
                  <View style={[s.status, { backgroundColor: TONE[statusFor(selected)].fill ?? '#f1f4f3' }]}>
                    <Text style={[s.statusText, { color: TONE[statusFor(selected)].ink }]}>
                      {STATUS_META[statusFor(selected)].label}
                    </Text>
                  </View>
                </>
              ) : (
                legend.map(k => (
                  <View key={k} style={s.legendItem}>
                    <View style={[s.dot, { backgroundColor: TONE[k].ink }]} />
                    <Text style={s.legendText}>{STATUS_META[k].label}</Text>
                  </View>
                ))
              )}
            </View>
          </View>

          {/* The month in numbers */}
          <View style={[s.card, s.figures]}>
            <View style={s.pctRow}>
              <View style={s.pctText}>
                <Text style={s.cardTitle}>Present this month</Text>
                <Text style={s.pctSub}>
                  {workDays > 0 ? `${presentDays} of ${workDays} working days` : 'Nothing marked yet'}
                </Text>
              </View>
              <Text style={[s.pct, workDays === 0 && s.pctNone]}>{presentPct}%</Text>
            </View>
            <View style={s.bar}>
              <View style={[s.barFill, { width: barWidth }]} />
            </View>
            <View style={s.stats}>
              {stats.map((x, i) => (
                <View key={x.label} style={[s.stat, i > 0 && s.statRule]}>
                  <Text style={[s.statValue, { color: x.ink }]}>{x.value}</Text>
                  <Text style={s.statLabel} numberOfLines={1}>
                    {x.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Day by day, with the punch — a school on biometric attendance */}
          {punchDays.length > 0 && (
            <View style={[s.card, s.daysCard]}>
              <Text style={s.cardTitle}>Day by day</Text>
              {punchDays.map((d, i) => (
                <DayRow key={d.date} day={d} status={statusFor(d.date)} last={i === punchDays.length - 1} />
              ))}
            </View>
          )}
          <BarSpace />
        </ScrollView>
      )}

      <MonthYearPicker
        visible={pickerVisible}
        current={currentMonth}
        accent={SITE.teal}
        onClose={() => setPickerVisible(false)}
        onSelect={m => {
          setSelected(null);
          setCurrentMonth(m);
        }}
      />
    </SitePage>
  );
};

export default AttendanceScreen;

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 24, gap: 14 },

  // The month, at the head of its calendar
  monthHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 6, paddingBottom: 8 },
  monthName: { flex: 1, minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6 },
  monthText: { flexShrink: 1, fontFamily: FONT_HEADING, fontSize: 18, fontWeight: '800', letterSpacing: -0.4, color: SITE.ink },
  monthArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },

  card: {
    paddingHorizontal: 12,
    paddingTop: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },

  // Grid
  weekRow: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 3 },
  weekLabel: { fontSize: 11, fontWeight: '600', color: SITE.muted, paddingVertical: 6 },
  dayInner: {
    width: DAY,
    height: DAY,
    borderRadius: DAY / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  dayToday: { borderColor: SITE.teal },
  daySelected: { backgroundColor: SITE.teal, borderColor: SITE.teal },
  dayNum: { fontSize: 14, fontWeight: '500' },
  dayNumToday: { color: SITE.teal700, fontWeight: '700' },
  dayNumSelected: { color: SITE.white, fontWeight: '700' },

  // What the tints mean, or the day being read
  foot: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 16,
    rowGap: 6,
    minHeight: 46,
    marginTop: 8,
    paddingHorizontal: 6,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#edf2f0',
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { fontSize: 12, color: SITE.muted },
  readout: { flex: 1, fontSize: 13.5, fontWeight: '600', color: SITE.ink },
  status: { paddingHorizontal: 11, paddingVertical: 4, borderRadius: 999 },
  statusText: { fontSize: 12, fontWeight: '600' },

  // The month in numbers
  cardTitle: { fontFamily: FONT_HEADING, fontSize: 16, fontWeight: '700', letterSpacing: -0.3, color: SITE.ink },
  figures: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14 },
  pctRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  pctText: { flex: 1, gap: 2 },
  pctSub: { fontSize: 12.5, color: SITE.muted },
  pct: { fontFamily: FONT_HEADING, fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.9, color: SITE.teal },
  pctNone: { color: SITE.hint },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: SITE.teal100 },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: SITE.teal },
  stats: { flexDirection: 'row', marginTop: 16 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statRule: { borderLeftWidth: 1, borderLeftColor: '#edf2f0' },
  statValue: { fontFamily: FONT_HEADING, fontSize: 19, lineHeight: 24, fontWeight: '800', letterSpacing: -0.4 },
  statLabel: { fontSize: 12, color: SITE.muted },

  // Day by day
  daysCard: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  dayRule: { borderBottomWidth: 1, borderBottomColor: '#edf2f0' },
  dayBody: { flex: 1, gap: 2 },
  dayDate: { fontSize: 14, fontWeight: '600', color: SITE.ink },
  punchLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  punchText: { fontSize: 12.5, color: SITE.muted },

  // Loading
  skWeekLabel: { paddingVertical: 8 },
  skEmptyDay: { width: DAY, height: DAY },

  // Error
  centeredBox: { alignItems: 'center', paddingTop: 72, paddingHorizontal: 24, gap: 10 },
  errorText: { fontSize: 14, color: SITE.muted, textAlign: 'center', lineHeight: 20 },
  linkText: { fontSize: 14, fontWeight: '600', color: SITE.teal700 },
});
