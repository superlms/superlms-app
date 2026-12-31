import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { FONT_HEADING } from '../../utils/appFont';
import { quietCaps } from '../../utils/quietCaps';
import { fmtTime, type TimetablePeriod } from '../../api/timetableApi';
import { SITE } from '../more/siteLook';
import { Words } from '../homework/homeworkUi';
import { DAYS, type Day } from './timetableData';
import { dateForDay, minutesOf, schoolToday } from './timetableUi';

/**
 * The teacher's Timetable in the website's look (user's ask of 2026-12-31): the
 * school week as rounded days, a small card for the chosen day — with the class
 * running now or the one coming up — then all its classes in one card,
 * numbered, those of an arrangement among them. The
 * student's and the admin's timetables keep the plain rows of timetableUi.
 */

export type PeriodState = 'done' | 'now' | 'next' | 'later';

/** Minutes since midnight, kept up to date while the page is open. */
export const useMinuteOfDay = (): number => {
  const read = () => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  };
  const [now, setNow] = useState(read);
  useEffect(() => {
    const timer = setInterval(() => setNow(read()), 15000);
    return () => clearInterval(timer);
  }, []);
  return now;
};

/**
 * Where each class of today stands against the clock. Classes that start
 * together (two sections at once) stand alike, so both can be "next".
 */
export const statesAt = (periods: TimetablePeriod[], now: number): PeriodState[] => {
  const upcoming = periods.map(p => minutesOf(p.start_time)).filter(m => m > now);
  const next = upcoming.length ? Math.min(...upcoming) : null;
  return periods.map(p => {
    const from = minutesOf(p.start_time);
    const to = minutesOf(p.end_time);
    if (from < 0) return 'later';
    if (from > now) return from === next ? 'next' : 'later';
    return to > now ? 'now' : 'done';
  });
};

/** "45 min", "1 hr", "1 hr 20 min" */
export const spell = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} hr` : '', m ? `${m} min` : ''].filter(Boolean).join(' ') || '0 min';
};

/**
 * The week with the periods this teacher takes for others put in, by time, on
 * the dates they are for — so only while that date is in the week on screen.
 */
export const withArrangements = (
  week: Record<Day, TimetablePeriod[]>,
  arrangements?: TimetablePeriod[] | null,
): Record<Day, TimetablePeriod[]> => {
  const out = { ...week };
  DAYS.forEach(day => {
    const date = dateForDay(day).format('YYYY-MM-DD');
    const extra = (arrangements ?? [])
      .filter(a => a.date === date)
      // The period's own id belongs to the other teacher's timetable.
      .map(a => ({ ...a, id: -(a.arrangement_id ?? a.id), has_substitute: false }));
    if (extra.length) {
      out[day] = [...week[day], ...extra].sort((a, b) => minutesOf(a.start_time) - minutesOf(b.start_time));
    }
  });
  return out;
};

/** "10th – A" */
export const classOf = (p: TimetablePeriod): string => [p.standard, p.section].filter(Boolean).join(' – ');

// ── The week ─────────────────────────────────────────────────────────────────
// The chosen day is filled teal; today, when it is not the chosen one, is
// ringed. A day with classes carries a dot.
export const WeekDays = ({
  selected,
  onSelect,
  busy,
}: {
  selected: Day;
  onSelect: (d: Day) => void;
  busy: (d: Day) => boolean;
}) => {
  const today = schoolToday();
  return (
    <View style={s.week}>
      {DAYS.map(day => {
        const on = day === selected;
        const isToday = day === today;
        const date = dateForDay(day);
        const has = busy(day);
        return (
          <TouchableOpacity
            key={day}
            activeOpacity={0.75}
            onPress={() => onSelect(day)}
            style={[s.day, isToday && s.dayToday, on && s.dayOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${date.format('dddd, D MMMM')}${has ? ', has classes' : ''}`}
          >
            <Text style={[s.dayName, on && s.dayNameOn]}>{day.slice(0, 3)}</Text>
            <Text style={[s.dayNum, isToday && s.dayNumToday, on && s.dayNumOn]}>{date.format('D')}</Text>
            <View style={[s.dot, has && (on ? s.dotOn : s.dotHas)]} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

// ── The chosen day ───────────────────────────────────────────────────────────
// A small card on a light wash of teal: the date, how many classes, and today
// the one running or coming up.
export const DaySummary = ({
  day,
  periods,
  states,
  now,
}: {
  day: Day;
  periods: TimetablePeriod[];
  /** Today's only: null on any other day. */
  states: PeriodState[] | null;
  now: number;
}) => {
  const running = periods.find((_, i) => states?.[i] === 'now');
  const coming = periods.find((_, i) => states?.[i] === 'next');
  const about = running ?? coming;
  const line = !states
    ? null
    : running
    ? `${quietCaps(running.subject)} · ${spell(minutesOf(running.end_time) - now)} left`
    : coming
    ? `${quietCaps(coming.subject)} in ${spell(minutesOf(coming.start_time) - now)}`
    : 'All classes are done for today';
  return (
    <View style={s.summary}>
      <View style={s.summaryRow}>
        <Text style={s.date} numberOfLines={1}>
          {`${states ? 'Today, ' : ''}${dateForDay(day).format(states ? 'D MMMM' : 'dddd, D MMMM')}`}
        </Text>
        <Text style={s.count}>{`${periods.length} ${periods.length === 1 ? 'class' : 'classes'}`}</Text>
      </View>
      {!!line && (
        <Text style={s.line} numberOfLines={1}>
          {!!about && <Text style={s.lineLabel}>{running ? 'Now: ' : 'Next: '}</Text>}
          {line}
        </Text>
      )}
    </View>
  );
};

// ── The day's classes, in one card ───────────────────────────────────────────
//  1  08:00 AM │ Science                              ✓
//     08:45 AM │ 9th – B
//  ─────────────────────────────────────────────────────
//  2  11:30 AM │ Mathematics                          ◉
//     12:15 PM │ 10th – A
//              │ Arrangement · in place of Ravi Kumar
export const ClassTable = ({
  periods,
  states,
  arranged,
  skeleton,
}: {
  periods: TimetablePeriod[];
  /** Today's only. */
  states?: PeriodState[] | null;
  /** Whether another teacher takes a class today. */
  arranged?: (p: TimetablePeriod) => boolean;
  skeleton?: boolean;
}) => (
  <View style={s.card}>
    {periods.map((p, i) => {
      const state = states?.[i];
      const done = state === 'done';
      const live = state === 'now';
      const meta = [classOf(p), arranged?.(p) ? 'Arranged' : ''].filter(Boolean).join(' · ');
      return (
        <View key={p.id} style={[s.row, i > 0 && s.rowLine, live && s.rowNow]}>
          <Words skeleton={skeleton} style={[s.number, live && s.teal]}>{String(i + 1)}</Words>
          <View style={s.time}>
            <Words skeleton={skeleton} style={[s.from, done && s.quiet, live && s.teal]}>{fmtTime(p.start_time) || '—'}</Words>
            {!!p.end_time && <Words skeleton={skeleton} style={s.to}>{fmtTime(p.end_time)}</Words>}
          </View>
          <View style={[s.bar, done && s.barDone]} />
          <View style={s.body}>
            <Words skeleton={skeleton} style={[s.subject, done && s.quiet]}>{quietCaps(p.subject)}</Words>
            {!!meta && <Words skeleton={skeleton} style={s.meta}>{meta}</Words>}
            {!!p.arrangement_id && (
              <Words skeleton={skeleton} style={s.arrangement}>
                {p.in_place_of ? `Arrangement · in place of ${p.in_place_of}` : 'Arrangement'}
              </Words>
            )}
          </View>
          {!!state && <StateMark state={state} />}
        </View>
      );
    })}
  </View>
);

// How a class of today stands, as an icon alone: a tick once it is over, a
// filled ring while it runs, a clock until then.
const MARKS: Record<PeriodState, { icon: string; color: string; label: string }> = {
  done: { icon: 'checkmark-circle', color: SITE.teal, label: 'Done' },
  now: { icon: 'radio-button-on', color: SITE.teal, label: 'Now' },
  next: { icon: 'time-outline', color: SITE.muted, label: 'Upcoming' },
  later: { icon: 'time-outline', color: SITE.muted, label: 'Upcoming' },
};

const StateMark = ({ state }: { state: PeriodState }) => (
  <View accessible accessibilityLabel={MARKS[state].label}>
    <VectorIcon iconSet="Ionicons" iconName={MARKS[state].icon} size={22} color={MARKS[state].color} />
  </View>
);

// ── Marked absent today ──────────────────────────────────────────────────────
// As the Super Admin's empty screens: their picture (App\Support\EmptyStateArt,
// 168 × 120: two cards, a person on the front one), here with a cross.
export const AbsentCard = () => (
  <View style={[s.card, s.absent]}>
    <View style={s.art}>
      <View style={s.artDisc} />
      <View style={[s.artDot, { left: 25, top: 91 }]} />
      <View style={[s.artDot, { left: 143, top: 27 }]} />
      <View style={s.artBack} />
      <View style={s.artFront}>
        <View style={s.artFace}>
          <VectorIcon iconSet="Ionicons" iconName="person" size={13} color={SITE.teal} />
        </View>
        <View style={s.artLines}>
          <View style={s.artLong} />
          <View style={s.artShort} />
        </View>
      </View>
      <View style={s.artBadge}>
        <VectorIcon iconSet="Ionicons" iconName="close" size={16} color={SITE.white} />
      </View>
    </View>
    <Text style={s.absentTitle}>You are absent today</Text>
    <Text style={s.absentText}>So no class is assigned to you.</Text>
  </View>
);

export const SummarySkeleton = () => <Skeleton width="100%" height={66} radius={18} />;

const s = StyleSheet.create({
  quiet: { color: SITE.muted },
  teal: { color: SITE.teal700 },

  // The week
  week: { flexDirection: 'row', gap: 7, paddingHorizontal: 16, paddingVertical: 14 },
  day: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 9,
    paddingBottom: 8,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
  },
  dayToday: { borderColor: SITE.teal },
  dayOn: { borderColor: SITE.teal, backgroundColor: SITE.teal },
  dayName: { fontSize: 11, fontWeight: '500', color: SITE.muted },
  dayNameOn: { color: SITE.teal100 },
  dayNum: { marginTop: 2, fontFamily: FONT_HEADING, fontSize: 17, lineHeight: 22, fontWeight: '800', color: SITE.ink },
  dayNumToday: { color: SITE.teal700 },
  dayNumOn: { color: SITE.white },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 3, backgroundColor: 'transparent' },
  dotHas: { backgroundColor: SITE.teal },
  dotOn: { backgroundColor: SITE.white },

  // The chosen day
  summary: {
    gap: 3,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(13,148,136,0.16)',
    backgroundColor: 'rgba(13,148,136,0.08)',
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  date: { flex: 1, fontFamily: FONT_HEADING, fontSize: 15, lineHeight: 21, fontWeight: '700', letterSpacing: -0.3, color: SITE.ink },
  count: { fontSize: 12.5, fontWeight: '600', color: SITE.teal700 },
  line: { fontSize: 13, lineHeight: 18, color: SITE.text },
  lineLabel: { fontWeight: '600', color: SITE.teal700 },

  // The classes
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 14, paddingVertical: 13 },
  rowLine: { borderTopWidth: 1, borderTopColor: '#edf2f0' },
  rowNow: { backgroundColor: SITE.teal50 },
  number: { minWidth: 16, textAlign: 'center', fontSize: 13.5, lineHeight: 18, fontWeight: '600', color: SITE.muted },
  time: { width: 66, gap: 3 },
  from: { fontSize: 13.5, lineHeight: 18, fontWeight: '600', color: SITE.ink },
  to: { fontSize: 12.5, lineHeight: 17, color: SITE.muted },
  bar: { width: 3, height: 34, borderRadius: 2, backgroundColor: SITE.teal },
  barDone: { backgroundColor: SITE.edge },
  body: { flex: 1, gap: 2 },
  subject: { fontFamily: FONT_HEADING, fontSize: 15, lineHeight: 20, fontWeight: '700', letterSpacing: -0.3, color: SITE.ink },
  meta: { fontSize: 13, lineHeight: 18, color: SITE.muted },
  arrangement: { fontSize: 12.5, lineHeight: 17, fontWeight: '600', color: SITE.teal700 },

  // Absent
  absent: { alignItems: 'center', paddingHorizontal: 20, paddingTop: 40, paddingBottom: 44 },
  absentTitle: { marginTop: 18, fontFamily: FONT_HEADING, fontSize: 17, lineHeight: 23, fontWeight: '700', letterSpacing: -0.2, color: SITE.ink },
  absentText: { marginTop: 6, fontSize: 13.5, lineHeight: 21, textAlign: 'center', color: SITE.muted },
  art: { width: 168, height: 120 },
  artDisc: {
    position: 'absolute', left: 32, top: 10, width: 104, height: 104, borderRadius: 52,
    borderWidth: 1, borderStyle: 'dashed', borderColor: SITE.teal100, backgroundColor: SITE.teal50,
  },
  artDot: { position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: '#b1e6db' },
  artBack: {
    position: 'absolute', left: 38, top: 30, width: 80, height: 48, borderRadius: 11,
    borderWidth: 1.5, borderColor: SITE.teal100, backgroundColor: SITE.white, transform: [{ rotate: '-7deg' }],
  },
  artFront: {
    position: 'absolute', left: 50, top: 44, width: 84, height: 50, borderRadius: 11, borderWidth: 1.5,
    borderColor: '#b1e6db', backgroundColor: SITE.white, flexDirection: 'row', alignItems: 'center', gap: 7, paddingLeft: 8,
  },
  artFace: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal100 },
  artLines: { gap: 5 },
  artLong: { width: 34, height: 6, borderRadius: 3, backgroundColor: '#b1e6db' },
  artShort: { width: 22, height: 5, borderRadius: 3, backgroundColor: SITE.teal100 },
  artBadge: {
    position: 'absolute', left: 120, top: 32, width: 24, height: 24, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal,
  },
});
