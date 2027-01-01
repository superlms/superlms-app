import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import moment from 'moment';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { BarSpace } from '../../components/FloatingBar';
import { useRefresh } from '../../hooks/useRefresh';
import { FONT_HEADING } from '../../utils/appFont';
import { apiErr } from '../../utils/filePickers';
import { YearMonth, getAdminCalendarYear } from '../../api/adminContentApi';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { PeriodHead, calendarStyles as look, isSunday, monthWeeks } from '../calendar/calendarLook';
import { WEEK_LABELS } from '../calendar/calendarTypes';
import { SITE, SitePage } from '../more/siteLook';
import { SubjectsError } from '../subjects/SubjectsScreen';

/**
 * The year at a glance, as the admin panel's Yearly view has it: a small white
 * card for every month with how many events it holds, and its days with a dot
 * under each one that has any. A month opens the calendar on it.
 */

const TITLE = 'Calendar';
const GAP = 12;

const MiniMonth = ({
  year,
  data,
  width,
  onPress,
}: {
  year: number;
  data: YearMonth;
  width: number;
  onPress: () => void;
}) => {
  const today = moment().format('YYYY-MM-DD');
  const weeks = useMemo(() => monthWeeks(`${year}-${String(data.month).padStart(2, '0')}`), [year, data.month]);

  return (
    <TouchableOpacity
      style={[look.card, s.month, { width }]}
      activeOpacity={0.75}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${data.name} ${year}, ${data.total} ${data.total === 1 ? 'event' : 'events'}`}
    >
      <View style={s.monthHead}>
        <Text style={s.monthName} numberOfLines={1}>
          {data.name}
        </Text>
        {data.total > 0 && (
          <View style={s.count}>
            <Text style={s.countText}>{data.total}</Text>
          </View>
        )}
      </View>
      <View style={s.week}>
        {WEEK_LABELS.map((l, i) => (
          <Text key={i} style={[s.cell, s.weekLabel]}>
            {l}
          </Text>
        ))}
      </View>
      {weeks.map((week, w) => (
        <View key={w} style={s.week}>
          {week.map((day, d) =>
            day ? (
              <View key={day} style={s.cell}>
                <Text style={[s.day, isSunday(day) && s.daySunday, day === today && s.dayToday]}>
                  {Number(day.slice(8))}
                </Text>
                <View style={[s.dot, (data.days?.[day] ?? 0) > 0 && s.dotOn]} />
              </View>
            ) : (
              <View key={`e${d}`} style={s.cell} />
            ),
          )}
        </View>
      ))}
    </TouchableOpacity>
  );
};

// The twelve months' cards while the year loads.
const YearSkeleton = ({ width }: { width: number }) => (
  <View style={s.months}>
    {Array.from({ length: 12 }, (_, i) => (
      <View key={i} style={[look.card, s.month, { width }]}>
        <View style={s.monthHead}>
          <Skeleton width={64} height={13} />
        </View>
        <Skeleton width="100%" height={128} radius={10} />
      </View>
    ))}
  </View>
);

const AdminCalendarYearScreen = ({ navigation, route }: any) => {
  const { width } = useWindowDimensions();
  const colW = Math.floor((width - 32 - GAP) / 2);

  const [year, setYear] = useState<number>(route?.params?.year ?? moment().year());
  const [months, setMonths] = useState<YearMonth[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Only the latest request lands, so paging quickly never shows another year's answer.
  const requestRef = useRef(0);
  const load = useCallback(async () => {
    const request = ++requestRef.current;
    setLoading(true);
    setError(null);
    try {
      const next = await getAdminCalendarYear(year);
      if (request === requestRef.current) setMonths(next);
    } catch (e) {
      if (request === requestRef.current) setError(apiErr(e, 'Could not load the year.'));
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    load();
  }, [load]);

  const { refreshing, onRefresh } = useRefresh(load);

  const total = months.reduce((sum, m) => sum + (m.total || 0), 0);

  // A month opens the calendar on it.
  const openMonth = (m: number) =>
    navigation.popTo('AdminCalendarHome', { month: `${year}-${String(m).padStart(2, '0')}` });

  return (
    <SitePage>
      <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={look.scroll}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={look.card}>
          <PeriodHead label={String(year)} unit="year" onShift={delta => setYear(y => y + delta)} />
          <View style={s.total}>
            {loading ? (
              <Skeleton width={120} height={11} />
            ) : (
              <Text style={s.totalText}>
                {error ? ' ' : `${total} ${total === 1 ? 'event' : 'events'} in ${year}`}
              </Text>
            )}
          </View>
        </View>

        {loading ? (
          <YearSkeleton width={colW} />
        ) : error ? (
          <SubjectsError message={error} onRetry={load} />
        ) : (
          <View style={s.months}>
            {months.map(m => (
              <MiniMonth key={m.month} year={year} data={m} width={colW} onPress={() => openMonth(m.month)} />
            ))}
          </View>
        )}
        <BarSpace />
      </ScrollView>
    </SitePage>
  );
};

export default AdminCalendarYearScreen;

const s = StyleSheet.create({
  total: { height: 20, marginTop: -6, marginBottom: 2, paddingLeft: 6, justifyContent: 'center' },
  totalText: { fontSize: 13, lineHeight: 18, color: SITE.muted },

  months: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, marginTop: GAP, paddingHorizontal: 16 },

  // One month
  month: { marginHorizontal: 0, paddingHorizontal: 8 },
  monthHead: {
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  monthName: {
    flexShrink: 1,
    fontFamily: FONT_HEADING,
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  count: {
    minWidth: 22,
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: SITE.teal100,
  },
  countText: { fontSize: 11, lineHeight: 15, fontWeight: '700', color: SITE.teal700 },
  week: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 1.5 },
  weekLabel: { textAlign: 'center', fontSize: 9, lineHeight: 15, fontWeight: '600', color: SITE.muted },
  day: { fontSize: 10.5, lineHeight: 14, color: SITE.ink },
  daySunday: { color: SITE.hint },
  dayToday: { fontWeight: '800', color: SITE.teal },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'transparent' },
  dotOn: { backgroundColor: SITE.teal },
});
