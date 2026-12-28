import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import moment from 'moment';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { quietCaps } from '../../utils/quietCaps';
import { dashboardErrorMessage } from '../../api/dashboardApi';
import { getTeacherAnalytics, type TeacherAnalytics as Data } from '../../api/analyticsApi';
import { LOW_ATTENDANCE, PASS_MARK, bandFor } from '../home/dashboardUi';
import { ClassAttendanceRows, WatchRows, attendanceOf, className, weekAverage } from '../home/dashTeacher';
import {
  BarRow,
  Caption,
  GraphKey,
  HomeCard,
  HomeError,
  HomeSkeleton,
  KpiCards,
  RING,
  RingChart,
  Tag,
  homeScroll,
} from '../home/homeLook';
import { SITE } from '../more/siteLook';
import { ColumnGraph } from './charts';
import { AnalyticsTabs, HeroCard, StatTiles } from './analyticsLook';
import { changeText, monthShort, pctOrDash, plural, weekLines } from './analyticsUi';

type Tab = 'overview' | 'attendance' | 'marks' | 'homework' | 'quiz' | 'timetable';

const TABS: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'marks', label: 'Marks' },
  { key: 'homework', label: 'Homework' },
  { key: 'quiz', label: 'Assignments' },
  { key: 'timetable', label: 'Timetable' },
];

const isTab = (t: unknown): t is Tab => TABS.some(x => x.key === t);

// Today across the teacher's classes: present out of those marked.
const today = (d: Data) => attendanceOf(d.attendance.by_class);

// The class average across every class-subject's latest exam, weighted by students.
const classAverage = (d: Data, key: 'average' | 'previous_average') => {
  const rows = d.marks.class_performance.filter(p => p[key] != null);
  const n = rows.reduce((t, p) => t + p.students, 0);
  return n > 0 ? Math.round(rows.reduce((t, p) => t + (p[key] as number) * p.students, 0) / n) : null;
};

// "Class 2 Section A · Hindi"
const classSubject = (cls: string, subject: string) => `${className(cls)} · ${quietCaps(subject)}`;

// Attendance month by month, and the average exam by exam, as columns.
const monthColumns = (months: { month: string; percentage: number | null }[]) =>
  months.map(m => ({
    key: m.month,
    label: monthShort(m.month),
    value: m.percentage,
    low: m.percentage != null && m.percentage < LOW_ATTENDANCE,
  }));

const examColumns = (marks: Data['marks']) =>
  marks.exams.map((e, i) => ({
    key: `${e.exam_name}-${i}`,
    label: quietCaps(e.exam_name) || 'Exam',
    sub: e.date ? moment(e.date, 'YYYY-MM-DD').format('MMM') : null,
    value: e.average,
    low: e.average != null && e.average < marks.pass_percentage,
  }));

/**
 * A teacher's Analytics: an overview, then a tab each for their classes'
 * attendance (and their own), the marks in their subjects, the homework and
 * quiz questions they have set, and their week of periods — graphs over time,
 * class set against class, and each exam against the one before.
 *
 * `tab` opens a tab straight away — the dashboard's "Details" and "All" links.
 */
const TeacherAnalytics = ({ navigation, tab: asked }: { navigation: any; tab?: string }) => {
  const [tab, setTab] = useState<Tab>(isTab(asked) ? asked : 'overview');
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Analytics stays mounted in the drawer, so a link asking for a tab arrives
  // as a new param: open it, then let the param go so the next visit is free.
  useEffect(() => {
    if (isTab(asked)) {
      setTab(asked);
      navigation.setParams({ tab: undefined });
    }
  }, [asked, navigation]);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getTeacherAnalytics());
    } catch (e: any) {
      console.log('[getTeacherAnalytics] Error:', e?.response?.status, e?.message);
      setError(dashboardErrorMessage(e));
    }
  }, []);

  const { refreshing, onRefresh } = useRefresh(load);
  useFocusLoad(load);

  const tabs = <AnalyticsTabs tabs={TABS} active={tab} onChange={setTab} />;

  if (!data) {
    return (
      <>
        {tabs}
        {error ? <HomeError message={error} onRetry={load} /> : <HomeSkeleton />}
      </>
    );
  }

  const go = (key: Tab) => () => setTab(key);
  const body = (() => {
    switch (tab) {
      case 'attendance':
        return <AttendanceTab data={data} navigation={navigation} />;
      case 'marks':
        return <MarksTab data={data} navigation={navigation} />;
      case 'homework':
        return <HomeworkTab data={data} navigation={navigation} />;
      case 'quiz':
        return <QuizTab data={data} navigation={navigation} />;
      case 'timetable':
        return <TimetableTab data={data} navigation={navigation} />;
      default:
        return <Overview data={data} go={go} navigation={navigation} />;
    }
  })();

  return (
    <>
      {tabs}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {body}
      </ScrollView>
    </>
  );
};

export default TeacherAnalytics;

// ── Overview ─────────────────────────────────────────────────────────────────
const Overview = ({ data, go, navigation }: { data: Data; go: (t: Tab) => () => void; navigation: any }) => {
  const t = today(data);
  const avg = classAverage(data, 'average');
  const prevAvg = classAverage(data, 'previous_average');
  const up = data.marks.upload;
  const hw = data.homework;
  const week = data.attendance.week;
  const weekAvg = weekAverage(week);
  const watch = data.attendance.watch;
  const months = data.attendance.months;
  const classesMonth = months[months.length - 1]?.percentage ?? null;
  const mine = data.my_attendance.this_month?.percentage ?? null;
  // The class-subjects whose marks are still to go in, emptiest first.
  const toEnter = (up?.items ?? []).filter(it => it.students > 0 && it.marks < it.students).sort((a, b) => a.marks / a.students - b.marks / b.students);

  return (
    <>
      <KpiCards
        items={[
          {
            icon: 'people-outline',
            label: 'Attendance',
            value: t.pct != null ? `${t.pct}%` : 'Pending',
            muted: t.pct == null,
            bar: t.pct,
            note:
              t.pct != null
                ? `${t.present} of ${t.marked} present today`
                : weekAvg != null
                ? `Not marked · week ${weekAvg}%`
                : `${t.roster} students · not marked`,
            low: t.pct != null && t.pct < LOW_ATTENDANCE,
            onPress: go('attendance'),
          },
          {
            icon: 'stats-chart-outline',
            label: 'Class average',
            value: avg != null ? `${avg}%` : 'No marks',
            muted: avg == null,
            bar: avg,
            note: avg != null ? 'Latest exams, your subjects' : 'Once marks are in',
            delta:
              avg != null && prevAvg != null
                ? { text: changeText(avg, prevAvg, 'previous') ?? '', good: avg >= prevAvg }
                : null,
            low: avg != null && avg < PASS_MARK,
            onPress: go('marks'),
          },
          {
            icon: 'create-outline',
            label: 'Marks entered',
            value: up ? `${up.done}/${up.total}` : 'None due',
            muted: !up,
            bar: up && up.total > 0 ? Math.round((up.done / up.total) * 100) : null,
            note: up ? quietCaps(up.exam_name) || 'Current exam' : 'No exam under way',
            onPress: go('marks'),
          },
          {
            icon: 'book-outline',
            label: 'Homework done',
            value: hw.total > 0 ? pctOrDash(hw.completion) : 'None set',
            muted: hw.total === 0 || hw.completion == null,
            bar: hw.total > 0 ? hw.completion : null,
            note: `${hw.total} set · ${hw.this_week} this week`,
            onPress: go('homework'),
          },
        ]}
      />

      {/* What is still to go in for the exam under way */}
      {!!up && toEnter.length > 0 && (
        <HomeCard
          icon="create-outline"
          title={`Marks to enter · ${quietCaps(up.exam_name) || 'Current exam'}`}
          sub={`${toEnter.length} of ${up.total} still to enter`}
          action="Upload"
          onAction={() => navigation.navigate('UploadMarks')}
        >
          {toEnter.slice(0, 4).map((it, i, list) => (
            <BarRow
              key={`${it.class}-${it.subject}`}
              label={classSubject(it.class, it.subject)}
              pct={Math.round((it.marks / it.students) * 100)}
              value={`${it.marks}/${it.students}`}
              empty={it.marks === 0}
              meta={it.marks === 0 ? `No marks yet · ${plural(it.students, 'student')}` : `${it.students - it.marks} students left`}
              isLast={i === list.length - 1}
            />
          ))}
        </HomeCard>
      )}

      {week.length > 0 && (
        <HomeCard
          icon="bar-chart-outline"
          title="Attendance, last 7 days"
          sub={weekAvg != null ? `All your classes · average ${weekAvg}%` : 'All your classes together'}
          action="More"
          onAction={go('attendance')}
        >
          <ColumnGraph
            data={week.map(d => ({
              key: d.date,
              label: moment(d.date, 'YYYY-MM-DD').format('ddd'),
              sub: d.holiday ? 'Off' : moment(d.date, 'YYYY-MM-DD').format('D'),
              value: d.percentage,
              low: d.percentage != null && d.percentage < LOW_ATTENDANCE,
            }))}
          />
        </HomeCard>
      )}

      {/* The month in four figures */}
      <HomeCard icon="calendar-outline" title={`${moment().format('MMMM')} so far`} sub="Your classes, and you">
        <StatTiles
          items={[
            { label: 'Class attendance', value: pctOrDash(classesMonth), low: classesMonth != null && classesMonth < LOW_ATTENDANCE },
            { label: 'My attendance', value: pctOrDash(mine), low: mine != null && mine < LOW_ATTENDANCE },
            { label: 'Periods a week', value: String(data.timetable.periods) },
            { label: 'Under 75%', value: String(watch.total), low: watch.total > 0 },
          ]}
        />
      </HomeCard>

      {data.marks.exams.length > 0 && (
        <HomeCard icon="trending-up-outline" title="Class average by exam" sub="Your subjects, all your classes" action="More" onAction={go('marks')}>
          <ColumnGraph data={examColumns(data.marks)} />
        </HomeCard>
      )}

      {watch.total > 0 && (
        <HomeCard icon="alert-circle-outline" title="Students to watch" sub={`${watch.total} under ${LOW_ATTENDANCE}% this month`} action="All" onAction={go('attendance')}>
          <WatchRows rows={watch.students.slice(0, 3)} />
        </HomeCard>
      )}
    </>
  );
};

// ── Attendance ───────────────────────────────────────────────────────────────
const AttendanceTab = ({ data, navigation }: { data: Data; navigation: any }) => {
  const a = data.attendance;
  const t = today(data);
  const me = data.my_attendance;
  const mine = me.this_month;
  const weekAvg = weekAverage(a.week);

  if (a.by_class.length === 0) {
    return <HeroCard kicker="Attendance" value="No classes yet" caption="Your classes’ attendance appears here once you’re assigned classes with students." />;
  }

  return (
    <>
      <HeroCard
        kicker="Attendance today"
        value={t.pct != null ? `${t.pct}%` : 'Not marked'}
        ring={t.pct}
        low={t.pct != null && t.pct < LOW_ATTENDANCE}
        band={t.pct != null ? bandFor(t.pct) : null}
        caption={[
          t.pct != null ? `${t.present} of ${t.marked} students present` : `${t.roster} students in ${plural(a.by_class.length, 'class', 'classes')}`,
          t.unmarked > 0 ? `${plural(t.unmarked, 'class', 'classes')} not marked` : null,
        ]
          .filter(Boolean)
          .join(' · ')}
        stats={[
          { label: 'Students', value: String(a.total_students) },
          { label: 'Week average', value: pctOrDash(weekAvg), low: weekAvg != null && weekAvg < LOW_ATTENDANCE },
          { label: 'Under 75%', value: String(a.watch.total), low: a.watch.total > 0 },
        ]}
      />

      <HomeCard icon="people-outline" title="Today by class" sub={plural(a.by_class.length, 'class', 'classes')} action="Mark" onAction={() => navigation.navigate('MarkAttendance')}>
        <ClassAttendanceRows rows={a.by_class} />
      </HomeCard>

      {a.week.length > 0 && (
        <HomeCard icon="bar-chart-outline" title="Last 7 days" sub="Present out of marked, all classes">
          <ColumnGraph
            data={a.week.map(d => ({
              key: d.date,
              label: moment(d.date, 'YYYY-MM-DD').format('ddd'),
              sub: d.holiday ? 'Off' : moment(d.date, 'YYYY-MM-DD').format('D MMM'),
              value: d.percentage,
              low: d.percentage != null && d.percentage < LOW_ATTENDANCE,
            }))}
          />
        </HomeCard>
      )}

      {a.months.some(m => m.percentage != null) && (
        <HomeCard icon="trending-up-outline" title="Six months" sub="All your classes together">
          <ColumnGraph data={monthColumns(a.months)} />
        </HomeCard>
      )}

      {a.month_by_class.length > 0 && (
        <HomeCard icon="podium-outline" title={`${moment().format('MMMM')}, class by class`} sub="Present so far, and school days marked">
          {a.month_by_class.map((c, i) => {
            const behind = c.school_days - c.marked_days;
            return (
              <BarRow
                key={c.class}
                label={className(c.class)}
                pct={c.percentage ?? 0}
                empty={c.percentage == null}
                value={c.percentage == null ? 'Not marked' : undefined}
                low={c.percentage != null && c.percentage < LOW_ATTENDANCE}
                tag={behind > 0 ? <Tag text={`${behind} ${behind === 1 ? 'day' : 'days'} unmarked`} tone="red" /> : null}
                meta={`${plural(c.students, 'student')} · marked on ${c.marked_days} of ${plural(c.school_days, 'school day')}`}
                isLast={i === a.month_by_class.length - 1}
              />
            );
          })}
        </HomeCard>
      )}

      <HomeCard
        icon="alert-circle-outline"
        title="Students to watch"
        sub={a.watch.total > 0 ? `${a.watch.total} under ${LOW_ATTENDANCE}% this month` : `Everyone is at ${LOW_ATTENDANCE}% or above this month`}
      >
        <WatchRows rows={a.watch.students} more={Math.max(a.watch.total - a.watch.students.length, 0)} />
      </HomeCard>

      {me.months.some(m => m.percentage != null) && (
        <HomeCard
          icon="person-outline"
          title="My attendance"
          sub={mine?.percentage != null ? `${mine.percentage}% in ${moment(mine.month, 'YYYY-MM').format('MMMM')}` : 'Your own, as the school marks it'}
        >
          <ColumnGraph data={monthColumns(me.months)} />
          {!!mine && (
            <>
              <Caption
                text={moment(mine.month, 'YYYY-MM').format('MMMM')}
                right={mine.holiday > 0 ? plural(mine.holiday, 'holiday') : null}
              />
              <RingChart
                center={pctOrDash(mine.percentage)}
                caption="present"
                low={mine.percentage != null && mine.percentage < LOW_ATTENDANCE}
                parts={[
                  { label: 'Present', count: mine.present, color: RING.good },
                  { label: 'Absent', count: mine.absent, color: RING.bad },
                ]}
              />
            </>
          )}
        </HomeCard>
      )}
    </>
  );
};

// ── Marks ────────────────────────────────────────────────────────────────────
const MarksTab = ({ data, navigation }: { data: Data; navigation: any }) => {
  const m = data.marks;
  const perf = m.class_performance;
  const avg = classAverage(data, 'average');
  const prevAvg = classAverage(data, 'previous_average');
  const students = perf.reduce((n, p) => n + p.students, 0);
  const passed = perf.reduce((n, p) => n + (p.passed ?? 0), 0);
  const absent = perf.reduce((n, p) => n + p.absent, 0);
  const grades = m.grades.filter(g => g.grade !== 'AB' || g.count > 0);
  const most = Math.max(1, ...grades.map(g => g.count));

  return (
    <>
      <HeroCard
        kicker="Class average · latest exams"
        value={avg != null ? `${avg}%` : 'No marks yet'}
        ring={avg}
        low={avg != null && avg < m.pass_percentage}
        band={avg != null ? bandFor(avg) : null}
        caption={
          avg != null
            ? [plural(perf.length, 'class and subject', 'classes and subjects'), changeText(avg, prevAvg, 'the exam before')]
                .filter(Boolean)
                .join(' · ')
            : 'Averages appear here once marks are saved for your subjects.'
        }
        stats={
          students > 0
            ? [
                { label: 'Passed', value: `${Math.round((passed / students) * 100)}%`, low: passed / students < 0.75 },
                { label: 'Students', value: String(students) },
                { label: 'Absent', value: String(absent), low: absent > 0 },
              ]
            : undefined
        }
      />

      {!!m.upload && (
        <HomeCard
          icon="create-outline"
          title={`Marks entry · ${quietCaps(m.upload.exam_name) || 'Current exam'}`}
          sub={`Complete for ${m.upload.done} of ${plural(m.upload.total, 'class and subject', 'classes and subjects')}`}
          action="Upload"
          onAction={() => navigation.navigate('UploadMarks')}
        >
          {m.upload.items.map((it, i) => {
            const pct = it.students > 0 ? Math.round((it.marks / it.students) * 100) : 0;
            return (
              <BarRow
                key={`${it.class}-${it.subject}`}
                label={classSubject(it.class, it.subject)}
                pct={pct}
                value={`${it.marks}/${it.students}`}
                empty={it.marks === 0}
                tag={it.students > 0 && it.marks >= it.students ? <Tag text="Done" tone="teal" /> : null}
                meta={`Marks for ${it.marks} of ${plural(it.students, 'student')} · copies up for ${it.copies}`}
                isLast={i === m.upload!.items.length - 1}
              />
            );
          })}
        </HomeCard>
      )}

      {m.exams.length > 0 && (
        <HomeCard icon="trending-up-outline" title="Class average by exam" sub="Your subjects, all your classes">
          <ColumnGraph data={examColumns(data.marks)} />
        </HomeCard>
      )}

      {perf.length > 0 && (
        <HomeCard icon="podium-outline" title="Class performance" sub="Latest exam · the tick is the exam before">
          <GraphKey items={[{ label: 'Latest exam', color: SITE.teal }, { label: 'Exam before', color: SITE.ink }]} />
          {perf.map((p, i) => {
            const change = changeText(p.average, p.previous_average, p.previous_exam || 'previous');
            return (
              <BarRow
                key={`${p.class}-${p.subject}-${i}`}
                label={classSubject(p.class, p.subject)}
                pct={p.average}
                low={p.average < m.pass_percentage}
                mark={p.previous_average}
                tag={
                  p.previous_average != null ? (
                    <Tag text={`${p.average >= p.previous_average ? '▲' : '▼'} ${Math.abs(p.average - p.previous_average)}%`} tone={p.average >= p.previous_average ? 'teal' : 'red'} />
                  ) : null
                }
                meta={[
                  p.exam_name,
                  `high ${p.highest}% · low ${p.lowest}%`,
                  p.passed != null ? `${p.passed}/${p.students} passed` : plural(p.students, 'student'),
                  p.absent ? `${p.absent} absent` : null,
                  change,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                isLast={i === perf.length - 1}
              />
            );
          })}
        </HomeCard>
      )}

      {grades.some(g => g.count > 0) && (
        <HomeCard icon="ribbon-outline" title="Grades given" sub="Latest exam in each class and subject">
          <ColumnGraph
            max={most}
            format={v => String(v)}
            selected={grades.reduce((a, b) => (b.count > a.count ? b : a), grades[0])?.grade}
            data={grades.map(g => ({ key: g.grade, label: g.grade, value: g.count, low: g.grade === 'F' || g.grade === 'AB' }))}
          />
        </HomeCard>
      )}
    </>
  );
};

// ── Homework ─────────────────────────────────────────────────────────────────
const HomeworkTab = ({ data, navigation }: { data: Data; navigation: any }) => {
  const hw = data.homework;
  const most = Math.max(1, ...hw.weeks.map(w => w.set));
  const lastWeek = hw.weeks[hw.weeks.length - 2]?.set ?? 0;
  const thisWeek = hw.weeks[hw.weeks.length - 1]?.set ?? 0;
  return (
    <>
      <HeroCard
        kicker="Homework marked done"
        value={hw.total > 0 ? pctOrDash(hw.completion) : 'None set yet'}
        ring={hw.total > 0 ? hw.completion : null}
        caption={hw.total > 0 ? `By students, across ${plural(hw.total, 'homework', 'homework')} you have set` : 'Homework you set, and how much of it students mark done, appears here.'}
        stats={[
          { label: 'Set in all', value: String(hw.total) },
          { label: 'This week', value: String(thisWeek) },
          { label: 'Last week', value: String(lastWeek) },
        ]}
      />
      <HomeCard icon="bar-chart-outline" title="Week by week" sub="Homework set each week" action="Open" onAction={() => navigation.navigate('Homework')}>
        <ColumnGraph max={most} format={v => String(v)} data={hw.weeks.map(w => ({ key: w.week, ...weekLines(w.label), value: w.set }))} />
      </HomeCard>
      {hw.by_class.length > 0 && (
        <HomeCard icon="people-outline" title="By class" sub="How much students have marked done">
          {hw.by_class.map((c, i) => (
            <BarRow
              key={c.class}
              label={className(c.class)}
              pct={c.percentage ?? 0}
              empty={c.percentage == null}
              value={c.percentage == null ? 'None yet' : undefined}
              low={c.percentage != null && c.percentage < 50}
              meta={`${plural(c.set, 'homework', 'homework')} set · ${plural(c.students, 'student')} · ${c.done} marked done`}
              isLast={i === hw.by_class.length - 1}
            />
          ))}
        </HomeCard>
      )}
    </>
  );
};

// ── Quiz ─────────────────────────────────────────────────────────────────────
const QuizTab = ({ data, navigation }: { data: Data; navigation: any }) => {
  const q = data.quiz;
  return (
    <>
      <HeroCard
        kicker="Assignments · students’ accuracy"
        value={q.accuracy != null ? `${q.accuracy}%` : q.questions > 0 ? 'No answers yet' : 'None set yet'}
        ring={q.accuracy}
        low={q.accuracy != null && q.accuracy < PASS_MARK}
        band={q.accuracy != null ? bandFor(q.accuracy) : null}
        caption={q.questions > 0 ? `On the ${plural(q.questions, 'question')} you have written` : 'Assignment questions you write, and how students answer them, appear here.'}
        stats={[
          { label: 'Questions', value: String(q.questions) },
          { label: 'Active', value: String(q.active) },
          { label: 'Answers', value: String(q.answers) },
          { label: 'Students', value: String(q.students) },
        ]}
      />
      {q.by_class.length > 0 && (
        <HomeCard icon="people-outline" title="By class" sub="Right out of answered" action="Open" onAction={() => navigation.navigate('Quiz')}>
          {q.by_class.map((c, i) => (
            <BarRow
              key={c.class}
              label={className(c.class)}
              pct={c.accuracy ?? 0}
              empty={c.accuracy == null}
              value={c.accuracy == null ? 'No answers' : undefined}
              low={c.accuracy != null && c.accuracy < PASS_MARK}
              meta={`${plural(c.questions, 'question')} · ${plural(c.answers, 'answer')}`}
              isLast={i === q.by_class.length - 1}
            />
          ))}
        </HomeCard>
      )}
    </>
  );
};

// ── Timetable ────────────────────────────────────────────────────────────────
const TimetableTab = ({ data, navigation }: { data: Data; navigation: any }) => {
  const t = data.timetable;
  if (t.periods === 0) {
    return <HeroCard kicker="Timetable" value="No periods yet" caption="Your week appears here once the timetable is set." />;
  }
  const most = Math.max(1, ...t.by_day.map(d => d.periods));
  const busiest = [...t.by_day].sort((a, b) => b.periods - a.periods)[0];
  const classes = t.by_class ?? [];
  const subjects = t.by_subject ?? [];
  const hours = Math.floor(t.minutes / 60);
  const mins = t.minutes % 60;

  return (
    <>
      <HeroCard
        kicker="Periods a week"
        value={String(t.periods)}
        caption={t.minutes > 0 ? `${hours} h${mins ? ` ${mins} min` : ''} of teaching a week` : null}
        stats={[
          { label: 'Classes', value: String(classes.length) },
          { label: 'Busiest day', value: busiest ? busiest.day : '—' },
          { label: 'A day, on average', value: String(Math.round((t.periods / Math.max(1, t.by_day.filter(d => d.periods > 0).length)) * 10) / 10) },
        ]}
      />
      <HomeCard icon="bar-chart-outline" title="Periods by day" action="Timetable" onAction={() => navigation.navigate('Timetable')}>
        <ColumnGraph max={most} format={v => String(v)} selected={busiest?.day} data={t.by_day.map(d => ({ key: d.day, label: d.day, value: d.periods }))} />
      </HomeCard>
      {classes.length > 0 && (
        <HomeCard icon="people-outline" title="By class" sub="Periods a week with each class">
          {classes.map((c, i) => (
            <BarRow
              key={c.name}
              label={className(c.name)}
              pct={Math.round((c.periods / t.periods) * 100)}
              value={plural(c.periods, 'period')}
              meta={`${Math.round((c.periods / t.periods) * 100)}% of your week`}
              isLast={i === classes.length - 1}
            />
          ))}
        </HomeCard>
      )}
      {subjects.length > 0 && (
        <HomeCard icon="albums-outline" title="By subject" sub="Periods a week in each subject">
          {subjects.map((sub, i) => (
            <BarRow
              key={sub.name}
              label={quietCaps(sub.name) || 'Subject'}
              pct={Math.round((sub.periods / t.periods) * 100)}
              value={plural(sub.periods, 'period')}
              meta={`${Math.round((sub.periods / t.periods) * 100)}% of your week`}
              isLast={i === subjects.length - 1}
            />
          ))}
        </HomeCard>
      )}
    </>
  );
};

const s = StyleSheet.create({
  scroll: homeScroll,
});
