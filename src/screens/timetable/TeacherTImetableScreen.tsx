import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useFocusLoad } from '../../hooks/useRefresh';
import { useLastLoaded } from '../../hooks/useLastLoaded';
import { BarSpace } from '../../components/FloatingBar';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SitePage } from '../more/siteLook';
import { HomeworkNote } from '../homework/homeworkLook';
import { SkeletonList } from '../homework/homeworkUi';
import type { Day } from './timetableData';
import { dateForDay, defaultDay, schoolToday } from './timetableUi';
import { AbsentCard, ClassTable, DaySummary, SummarySkeleton, WeekDays, statesAt, useMinuteOfDay, withArrangements } from './timetableLook';
import {
  getTeacherTimetable,
  buildDayMap,
  timetableErrorMessage,
  type TimetablePeriod,
} from '../../api/timetableApi';

const TITLE = 'Timetable';

type DayMap = Record<Day, TimetablePeriod[]>;

// What the first load ever is drawn from, in grey.
const SAMPLE = [8, 9, 10, 11].map(
  h => ({ id: h, subject: 'Mathematics', standard: '10th', section: 'A', start_time: `${h}:00`, end_time: `${h}:45` } as TimetablePeriod),
);

const TeacherTimetableScreen = ({ navigation }: any) => {
  const [selectedDay, setSelectedDay] = useState<Day>(defaultDay);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dayMap, setDayMap] = useState<DayMap | null>(null);
  // The school marked them absent today: no class of today is theirs.
  const [absent, setAbsent] = useState(false);
  const [last, rememberLast] = useLastLoaded<DayMap>('timetable:teacher');
  const now = useMinuteOfDay();

  // The skeleton shows on the first load, on a pull to refresh and on "Try
  // again"; coming back to the page updates it in place, and if that fails the
  // timetable already there stays.
  const load = useCallback(async (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    try {
      const res = await getTeacherTimetable();
      const map = withArrangements(buildDayMap(res?.timetable_by_day), res?.arrangements);
      setDayMap(map);
      setAbsent(!!res?.absent_today);
      setError(null);
      rememberLast(map);
    } catch (e: any) {
      console.log('[getTeacherTimetable] ❌', e?.response?.status, e?.message);
      setError(timetableErrorMessage(e));
      if (showSkeleton) setDayMap(null);
    } finally {
      setLoading(false);
    }
  }, [rememberLast]);

  const reload = useCallback(() => load(true), [load]);

  useFocusLoad(load);

  const isToday = selectedDay === schoolToday();
  const periods = dayMap?.[selectedDay] ?? [];
  const states = isToday ? statesAt(periods, now) : null;
  const remembered = last?.[selectedDay];

  return (
    <SitePage>
      <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />

      <WeekDays selected={selectedDay} onSelect={setSelectedDay} busy={d => !!(dayMap ?? last)?.[d]?.length} />

      {loading ? (
        <SkeletonList bare>
          <View style={s.list}>
            <SummarySkeleton />
            <ClassTable periods={remembered?.length ? remembered : SAMPLE} skeleton />
          </View>
        </SkeletonList>
      ) : (
        <ScrollView
          style={s.fill}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.list}
          // The skeleton stands in for the spinner.
          refreshControl={<AppRefreshControl refreshing={false} onRefresh={reload} />}
        >
          {!dayMap ? (
            <HomeworkNote
              icon="cloud-offline-outline"
              title="Could not load"
              text={error ?? undefined}
              action="Try again"
              onAction={reload}
            />
          ) : isToday && absent ? (
            <AbsentCard />
          ) : periods.length === 0 ? (
            <HomeworkNote
              icon="time-outline"
              kicker={dateForDay(selectedDay).format('dddd, D MMMM')}
              title="No classes"
              text={isToday ? 'You are not teaching today.' : `You are not teaching on ${selectedDay}.`}
            />
          ) : (
            <>
              <DaySummary day={selectedDay} periods={periods} states={states} now={now} />
              {/* The server's substitute is today's, whichever day the class is on. */}
              <ClassTable periods={periods} states={states} arranged={p => isToday && p.has_substitute} />
            </>
          )}
          <BarSpace />
        </ScrollView>
      )}
    </SitePage>
  );
};

export default TeacherTimetableScreen;

const s = StyleSheet.create({
  fill: { flex: 1 },
  list: { paddingHorizontal: 16, paddingBottom: 32, gap: 12 },
});
