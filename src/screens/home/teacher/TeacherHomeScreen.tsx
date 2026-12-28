import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import moment from 'moment';
import TopBar from '../../../components/TopBar';
import AppRefreshControl from '../../../components/AppRefreshControl';
import { useRefresh, useFocusLoad } from '../../../hooks/useRefresh';
import { BarSpace } from '../../../components/FloatingBar';
import { quietCaps } from '../../../utils/quietCaps';
import {
  getTeacherDashboard,
  dashboardErrorMessage,
  type TeacherDashboard,
} from '../../../api/dashboardApi';
import { LOW_ATTENDANCE, PASS_MARK, clock12, periodStates } from '../dashboardUi';
import { examSoon } from '../dashExams';
import { attendanceToday, className, weekAverage } from '../dashTeacher';
import {
  Arrow,
  BarRow,
  Caption,
  ColumnChart,
  DateLine,
  ExamList,
  HomeCard,
  HomeError,
  HomeSkeleton,
  KpiCards,
  LOW_INK,
  Letter,
  PeriodLine,
  RING,
  RingChart,
  Row,
  Tag,
  TodoCard,
  homeScroll,
} from '../homeLook';
import { SITE, SitePage } from '../../more/siteLook';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * A teacher's day at a glance: what is still to do (today's register), four
 * headline figures, then the day's periods, each class's attendance and the
 * week behind it, the students slipping under 75%, how the last exams went,
 * and the homework, exams and notices. In the website's look (homeLook).
 */
const TeacherHomeScreen = () => {
  const navigation = useNavigation<any>();
  const [data, setData] = useState<TeacherDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getTeacherDashboard());
    } catch (e: any) {
      console.log('[getTeacherDashboard] Error:', e?.response?.status, e?.message);
      setError(dashboardErrorMessage(e));
    }
  }, []);

  const { refreshing, onRefresh } = useRefresh(load);

  // Loads on arrival, and refreshes quietly on every return to the dashboard.
  useFocusLoad(load);

  const topBar = (
    <TopBar
      onAvatarPress={() => navigation.navigate('TeacherProfile')}
      onBellPress={() => navigation.navigate('Notifications', { role: 'teacher' })}
    />
  );

  if (!data) {
    return (
      <SitePage>
        {topBar}
        {error ? <HomeError message={error} onRetry={load} /> : <HomeSkeleton />}
      </SitePage>
    );
  }

  const { totals, notices } = data;
  const classes = data.today_classes ?? [];
  const states = periodStates(classes);
  const doneCount = states.filter(st => st === 'done').length;
  const nowIndex = states.indexOf('now');
  const nextIndex = states.indexOf('next');
  const byClass = data.class_attendance?.by_class ?? [];
  const today = attendanceToday(data);
  const homework = data.homework?.recent ?? [];
  const week = data.class_attendance?.week ?? [];
  const weekAvg = weekAverage(week);
  const watch = data.class_attendance?.watch;
  const performance = data.class_performance ?? [];
  const exams = data.exams?.upcoming ?? [];
  const students = totals?.total_students || today.roster;

  const toAnalytics = (tab?: string) => () => navigation.navigate('Analytics', { userRole: 'teacher', tab });
  const toMark = () => navigation.navigate('MarkAttendance');

  // "Friday, 23 October · 1 class · 46 students"
  const dateLine = [
    moment().format('dddd, D MMMM'),
    byClass.length > 0 ? plural(byClass.length, 'class', 'classes') : null,
    students > 0 ? plural(students, 'student') : null,
  ]
    .filter(Boolean)
    .join(' · ');

  // "Now · Class 10 A" · "Next at 11:30 AM" · "All done for today"
  const classesNote =
    classes.length === 0
      ? 'None today'
      : nowIndex >= 0
      ? `Now · ${classes[nowIndex].class ? className(classes[nowIndex].class) : quietCaps(classes[nowIndex].subject)}`
      : nextIndex >= 0
      ? `Next at ${clock12(classes[nextIndex].time)}`
      : 'All done for today';

  // The register still to take: one class by name, several by count.
  const pending = today.pending;
  const pendingText =
    pending.length === 1
      ? `${className(pending[0].class)} · ${plural(pending[0].total, 'student')}`
      : pending.map(c => className(c.class)).join(', ');

  return (
    <SitePage>
      {topBar}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={homeScroll}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <DateLine text={dateLine} />

        {pending.length > 0 && (
          <TodoCard
            icon="checkbox-outline"
            title={pending.length === 1 ? 'Attendance not marked' : `${pending.length} classes not marked`}
            text={pendingText}
            action="Mark now"
            onAction={toMark}
          />
        )}

        {/* The four numbers worth checking, each saying what it means */}
        <KpiCards
          items={[
            {
              icon: 'time-outline',
              label: 'Classes today',
              value: classes.length > 0 ? `${doneCount}/${classes.length}` : 'None',
              muted: classes.length === 0,
              note: classesNote,
              bar: classes.length > 0 ? (doneCount / classes.length) * 100 : 0,
              onPress: () => navigation.navigate('Timetable'),
            },
            {
              icon: 'people-outline',
              label: 'Attendance',
              value: today.pct != null ? `${today.pct}%` : byClass.length > 0 ? 'Pending' : 'No classes',
              muted: today.pct == null,
              note:
                today.pct != null
                  ? `${today.present} of ${today.marked} present`
                  : weekAvg != null
                  ? `Week average ${weekAvg}%`
                  : 'Not marked yet',
              low: today.pct != null && today.pct < LOW_ATTENDANCE,
              bar: today.pct ?? 0,
              onPress: today.pct == null && pending.length > 0 ? toMark : toAnalytics('attendance'),
            },
            {
              icon: 'book-outline',
              label: 'Homework',
              value: String(totals?.homework_count ?? 0),
              note: homework[0]?.date ? `Last set ${homework[0].date}` : 'None set yet',
              onPress: () => navigation.navigate('Homework'),
            },
            {
              icon: 'document-text-outline',
              label: 'Exams',
              value: String(totals?.upcoming_exams ?? exams.length),
              note: exams[0] ? examSoon(exams[0]) : 'None coming up',
              onPress: () => navigation.navigate('Exams'),
            },
          ]}
        />

        {/* Today's classes, against the clock */}
        {classes.length > 0 && (
          <HomeCard
              icon="time-outline"
              title="Today's schedule"
              sub={`${plural(classes.length, 'period')} · ${doneCount} done`}
              action="Timetable"
              onAction={() => navigation.navigate('Timetable')}
          >
            {classes.map((c, i) => (
              <PeriodLine
                key={`${c.time}-${i}`}
                start={c.time}
                end={c.end_time}
                title={quietCaps(c.subject)}
                meta={[c.class ? className(c.class) : null, c.room ? `Room ${c.room}` : null].filter(Boolean).join(' · ')}
                state={states[i]}
                isFirst={i === 0}
                isLast={i === classes.length - 1}
              />
            ))}
          </HomeCard>
        )}

        {/* Who is in today, class by class, and the week behind it */}
        {byClass.length > 0 && (
          <HomeCard
              icon="people-outline"
              title="Attendance today"
              sub={
                today.pct != null
                  ? `${today.pct}% · ${today.present} of ${today.marked} present`
                  : `${plural(today.roster, 'student')} · not marked yet`
              }
              action="Details"
              onAction={toAnalytics('attendance')}
          >
            {today.pct != null && (
              <RingChart
                center={`${today.pct}%`}
                caption="present"
                low={today.pct < LOW_ATTENDANCE}
                parts={[
                  { label: 'Present', count: today.present, color: RING.good },
                  { label: 'Absent', count: Math.max(today.marked - today.present, 0), color: RING.bad },
                  { label: 'Not marked', count: Math.max(today.roster - today.marked, 0), color: RING.rest },
                ]}
              />
            )}
            {byClass.map((c, i) => {
              const marked = c.marked ?? c.total;
              const open = c.holiday || c.marked === 0;
              const pct = marked > 0 ? Math.round((c.present / marked) * 100) : 0;
              const absent = c.absent ?? Math.max(marked - c.present, 0);
              return (
                <BarRow
                  key={`${c.class}-${i}`}
                  label={className(c.class)}
                  pct={open ? 0 : pct}
                  value={c.holiday ? 'Holiday' : c.marked === 0 ? 'Not marked' : undefined}
                  empty={open}
                  low={!open && pct < LOW_ATTENDANCE}
                  meta={
                    open
                      ? plural(c.total, 'student')
                      : [`${c.present} present`, `${absent} absent`, c.total > marked ? `${c.total - marked} not marked` : null]
                          .filter(Boolean)
                          .join(' · ')
                  }
                  isLast={i === byClass.length - 1}
                />
              );
            })}
            {week.length > 0 && (
              <>
                <Caption
                  text="Last 7 days"
                  right={weekAvg != null ? `Average ${weekAvg}%` : null}
                  low={weekAvg != null && weekAvg < LOW_ATTENDANCE}
                />
                <ColumnChart
                  data={week.map(d => ({
                    key: d.date,
                    label: moment(d.date, 'YYYY-MM-DD').format('ddd'),
                    sub: d.holiday ? 'Off' : moment(d.date, 'YYYY-MM-DD').format('D'),
                    value: d.percentage,
                    low: d.percentage != null && d.percentage < LOW_ATTENDANCE,
                  }))}
                />
              </>
            )}
          </HomeCard>
        )}

        {/* The students slipping under 75% this month */}
        {!!watch && watch.total > 0 && (
          <HomeCard
              icon="alert-circle-outline"
              title="Students to watch"
              sub={`${watch.total} under ${LOW_ATTENDANCE}% this month`}
              action="All"
              onAction={toAnalytics('attendance')}
          >
            {watch.students.slice(0, 3).map((st, i, list) => {
              const name = quietCaps(st.name) || 'Student';
              return (
                <Row
                  key={`${st.name}-${st.class}-${i}`}
                  lead={<Letter text={name} />}
                  title={name}
                  meta={[
                    className(st.class),
                    st.roll_no != null && st.roll_no !== '' ? `Roll ${st.roll_no}` : null,
                    `${st.present_days} of ${st.working_days} days`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  trailing={<Text style={s.watchPct}>{st.percentage}%</Text>}
                  isLast={i === list.length - 1}
                />
              );
            })}
            {watch.total > 3 && <Text style={s.more}>and {watch.total - 3} more</Text>}
          </HomeCard>
        )}

        {/* Each class and subject's latest exam, against the one before */}
        {performance.length > 0 && (
          <HomeCard
              icon="trophy-outline"
              title="Class performance"
              sub="Latest exam · the tick is the exam before"
              action="Details"
              onAction={toAnalytics('marks')}
          >
            {performance.slice(0, 4).map((p, i, list) => (
              <BarRow
                key={`${p.class}-${p.subject}-${i}`}
                label={`${className(p.class)} · ${quietCaps(p.subject)}`}
                pct={p.average}
                low={p.average < PASS_MARK}
                mark={p.previous_average}
                tag={
                  p.previous_average != null ? (
                    <Tag
                      text={`${p.average >= p.previous_average ? '▲' : '▼'} ${Math.abs(p.average - p.previous_average)}%`}
                      tone={p.average >= p.previous_average ? 'teal' : 'red'}
                    />
                  ) : null
                }
                meta={[p.exam_name, `high ${p.highest}% · low ${p.lowest}%`, p.passed != null ? `${p.passed}/${p.students} passed` : null]
                  .filter(Boolean)
                  .join(' · ')}
                isLast={i === list.length - 1}
              />
            ))}
          </HomeCard>
        )}

        {homework.length > 0 && (
          <HomeCard
              icon="book-outline"
              title="Assigned homework"
              sub={`${totals?.homework_count ?? homework.length} in all`}
              action="See all"
              onAction={() => navigation.navigate('Homework')}
          >
            {homework.map((hw, i) => {
              const done = typeof hw.done === 'number' ? hw.done : null;
              return (
                <Row
                  key={hw.id}
                  lead={<Letter text={quietCaps(hw.subject_name) || hw.title} />}
                  title={quietCaps(hw.title) || 'Homework'}
                  meta={[quietCaps(hw.subject_name), hw.class ? className(hw.class) : null, hw.date].filter(Boolean).join(' · ')}
                  trailing={
                    done != null && (hw.students ?? 0) > 0 ? (
                      <Tag text={`${done}/${hw.students} done`} tone={done >= (hw.students ?? 0) ? 'teal' : 'grey'} />
                    ) : null
                  }
                  onPress={() => navigation.navigate('Homework')}
                  isLast={i === homework.length - 1}
                />
              );
            })}
          </HomeCard>
        )}

        {exams.length > 0 && (
          <HomeCard
              icon="document-text-outline"
              title="Upcoming exams"
              sub={`${exams.length} scheduled`}
              action="See all"
              onAction={() => navigation.navigate('Exams')}
          >
            <ExamList exams={exams} />
          </HomeCard>
        )}

        {notices.length > 0 && (
          <HomeCard icon="megaphone-outline" title="Notices">
            {notices.map((n, i) => (
              <Row
                key={n.id}
                title={n.title || 'Notice'}
                meta={n.time}
                trailing={<Arrow />}
                onPress={() => navigation.navigate('Notifications', { role: 'teacher' })}
                isLast={i === notices.length - 1}
              />
            ))}
          </HomeCard>
        )}
        <BarSpace />
      </ScrollView>
    </SitePage>
  );
};

export default TeacherHomeScreen;

const s = StyleSheet.create({
  watchPct: { fontSize: 15, fontWeight: '700', color: LOW_INK },
  more: { paddingBottom: 10, fontSize: 12.5, color: SITE.muted },
});
