import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import moment from 'moment';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { FONT_HEADING } from '../../utils/appFont';
import { CARD_EDGE, SITE } from '../more/siteLook';
import { WEEK_LABELS, chunkWeeks } from './calendarTypes';

/**
 * The calendar in the website's look, shared by the student's, the teacher's
 * and the admin's pages: the month in one white card, as Attendance has it, and
 * under it the chosen day's events straight on the page, in Notifications' own
 * rows (notificationLook).
 */

// A day's circle.
const DAY = 38;
const ROW_LINE = '#edf2f0';

/** A month (YYYY-MM) as weeks starting on Monday, null for the neighbouring months' days. */
export const monthWeeks = (key: string) => {
  const start = moment(key, 'YYYY-MM');
  const days: (string | null)[] = Array((start.day() + 6) % 7).fill(null);
  for (let d = 1; d <= start.daysInMonth(); d++) days.push(`${key}-${String(d).padStart(2, '0')}`);
  while (days.length % 7 !== 0) days.push(null);
  return chunkWeeks(days);
};

export const isSunday = (date: string) => moment(date, 'YYYY-MM-DD').day() === 0;

const Arrow = ({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) => (
  <TouchableOpacity
    style={s.arrow}
    activeOpacity={0.6}
    hitSlop={5}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={label}
  >
    <VectorIcon iconSet="Ionicons" iconName={icon} size={16} color={SITE.teal700} />
  </TouchableOpacity>
);

/** The month or year being shown (a tap opens the picker, when there is one) and its arrows. */
export const PeriodHead = ({
  label,
  unit,
  onPick,
  onShift,
}: {
  label: string;
  unit: 'month' | 'year';
  onPick?: () => void;
  onShift: (delta: number) => void;
}) => (
  <View style={s.head}>
    <TouchableOpacity
      style={s.headName}
      activeOpacity={0.6}
      disabled={!onPick}
      onPress={onPick}
      accessibilityRole={onPick ? 'button' : 'header'}
      accessibilityLabel={onPick ? `${label}, choose another ${unit}` : label}
    >
      <Text style={s.headText} numberOfLines={1}>
        {label}
      </Text>
      {!!onPick && <VectorIcon iconSet="Ionicons" iconName="chevron-down" size={15} color={SITE.muted} />}
    </TouchableOpacity>
    <Arrow icon="chevron-back" label={`Previous ${unit}`} onPress={() => onShift(-1)} />
    <Arrow icon="chevron-forward" label={`Next ${unit}`} onPress={() => onShift(1)} />
  </View>
);

/** The month's days: the chosen one filled teal, today ringed, a dot under each that has events. */
export const MonthDays = ({
  month,
  selected,
  marked,
  onSelect,
}: {
  /** YYYY-MM */
  month: string;
  selected: string;
  marked: Record<string, boolean>;
  onSelect: (date: string) => void;
}) => {
  const weeks = useMemo(() => monthWeeks(month), [month]);
  const today = moment().format('YYYY-MM-DD');

  return (
    <View>
      <View style={s.week}>
        {WEEK_LABELS.map((l, i) => (
          <View key={i} style={s.cell}>
            <Text style={s.weekLabel}>{l}</Text>
          </View>
        ))}
      </View>
      {weeks.map((week, w) => (
        <View key={w} style={s.week}>
          {week.map((day, d) => {
            if (!day) return <View key={`e${d}`} style={s.cell} />;
            const on = day === selected;
            const isToday = day === today;
            return (
              <TouchableOpacity
                key={day}
                style={s.cell}
                activeOpacity={0.6}
                onPress={() => onSelect(day)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${moment(day).format('dddd, D MMMM')}${marked[day] ? ', has events' : ''}`}
              >
                <View
                  // Remounted when it turns selected: on Android a view whose
                  // background is switched on later can draw as a square.
                  key={on ? 'on' : 'off'}
                  style={[s.day, isToday && s.dayToday, on && s.dayOn]}
                >
                  <Text
                    style={[
                      s.dayText,
                      isSunday(day) && s.daySunday,
                      isToday && s.dayTextToday,
                      on && s.dayTextOn,
                    ]}
                  >
                    {Number(day.slice(8))}
                  </Text>
                  {!!marked[day] && <View style={[s.dot, on && s.dotOn]} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
};

/** Figures side by side at the foot of the month's card; bars until they are known. */
export const MonthFigures = ({ items }: { items: { label: string; value?: number }[] }) => (
  <View style={s.figures}>
    {items.map((f, i) => (
      <View key={f.label} style={[s.figure, i > 0 && s.figureLine]}>
        {f.value === undefined ? (
          <View style={s.skFigure}>
            <Skeleton width={24} height={16} />
          </View>
        ) : (
          <Text style={s.figureValue}>{f.value}</Text>
        )}
        <Text style={s.figureLabel} numberOfLines={1}>
          {f.label}
        </Text>
      </View>
    ))}
  </View>
);

/** A heading over a run of events, with how many there are. */
export const EventsHead = ({ title, count }: { title: string; count?: number }) => (
  <View style={s.eventsHead}>
    <Text style={s.eventsTitle}>{title}</Text>
    {!!count && (
      <Text style={s.eventsCount}>
        {count} {count === 1 ? 'event' : 'events'}
      </Text>
    )}
  </View>
);

/** Said where there are no events, with a way to add one where there is. */
export const NoEvents = ({ text, action, onAction }: { text: string; action?: string; onAction?: () => void }) => (
  <View style={s.none}>
    <Text style={s.noneText}>{text}</Text>
    {!!action && (
      <TouchableOpacity onPress={onAction} activeOpacity={0.6} hitSlop={10} accessibilityRole="button">
        <Text style={s.noneAction}>{action}</Text>
      </TouchableOpacity>
    )}
  </View>
);

/** On an event's page, its time under the day. */
export const EventTime = ({ children }: { children: string }) => <Text style={s.time}>{children}</Text>;

/** On an event's page, a word on where it stands: cancelled (in red), completed. */
export const EventState = ({ children, danger }: { children: string; danger?: boolean }) => (
  <View style={[s.state, danger && s.stateDanger]}>
    <Text style={[s.stateText, danger && s.stateTextDanger]}>{children}</Text>
  </View>
);

const TITLE_W = ['62%', '48%', '70%'];

/** The chosen day's events while the month loads; `rows` 0 where it is known to have none. */
export const EventsSkeleton = ({ rows = 3 }: { rows?: number }) =>
  rows === 0 ? (
    <View style={s.none}>
      <View style={s.skNone}>
        <Skeleton width={70} height={11} />
      </View>
    </View>
  ) : (
    <View>
      <View style={s.skTabs}>
        {[46, 76, 62, 64].map(w => (
          <Skeleton key={w} width={w} height={36} radius={18} />
        ))}
      </View>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={[s.skRow, i > 0 && s.skRowLine]}>
          <Skeleton width={42} height={42} radius={21} />
          <View style={s.skWords}>
            <Skeleton width={TITLE_W[i % TITLE_W.length]} height={14} />
            <Skeleton width="90%" height={11} />
            <Skeleton width={110} height={10} />
          </View>
        </View>
      ))}
    </View>
  );

export const calendarStyles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingTop: 14, paddingBottom: 32 },
  noneOfKind: { marginTop: 10 },
  card: {
    marginHorizontal: 16,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 10,
    borderRadius: 20,
    ...CARD_EDGE,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },
});

const s = StyleSheet.create({
  // The month's name and its arrows
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 6, paddingBottom: 8 },
  headName: { flex: 1, minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6 },
  headText: {
    flexShrink: 1,
    fontFamily: FONT_HEADING,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: SITE.ink,
  },
  arrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },

  // Days
  week: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 3 },
  weekLabel: { paddingVertical: 6, fontSize: 11, fontWeight: '600', color: SITE.muted },
  day: {
    width: DAY,
    height: DAY,
    borderRadius: DAY / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  dayToday: { borderColor: SITE.teal },
  dayOn: { borderColor: SITE.teal, backgroundColor: SITE.teal },
  dayText: { fontSize: 14, lineHeight: 18, fontWeight: '500', color: SITE.ink },
  daySunday: { color: SITE.hint },
  dayTextToday: { fontWeight: '700', color: SITE.teal700 },
  dayTextOn: { fontWeight: '700', color: SITE.white },
  dot: { position: 'absolute', bottom: 3, width: 5, height: 5, borderRadius: 2.5, backgroundColor: SITE.teal },
  dotOn: { backgroundColor: SITE.white },

  // Figures
  figures: { flexDirection: 'row', marginTop: 8, paddingTop: 12, paddingBottom: 2, borderTopWidth: 1, borderTopColor: ROW_LINE },
  figure: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 2 },
  figureLine: { borderLeftWidth: 1, borderLeftColor: ROW_LINE },
  figureValue: {
    fontFamily: FONT_HEADING,
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: SITE.ink,
  },
  figureLabel: { fontSize: 12, lineHeight: 16, color: SITE.muted },

  // Events
  eventsHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 22,
    marginHorizontal: 20,
  },
  eventsTitle: {
    flexShrink: 1,
    fontFamily: FONT_HEADING,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  eventsCount: { fontSize: 12.5, lineHeight: 18, color: SITE.muted },
  none: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 6,
    marginHorizontal: 20,
  },
  noneText: { flexShrink: 1, fontSize: 14, lineHeight: 20, color: SITE.muted },
  noneAction: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: SITE.teal700 },

  // An event's page
  time: { marginTop: 2, fontSize: 12, lineHeight: 17, color: SITE.muted },
  state: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#f1f4f3',
  },
  stateDanger: { backgroundColor: '#fde8ec' },
  stateText: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: SITE.muted },
  stateTextDanger: { color: '#d02c4c' },

  // Loading, at the heights of the real lines
  skFigure: { height: 24, justifyContent: 'center' },
  skNone: { height: 20, justifyContent: 'center' },
  skTabs: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingTop: 12 },
  skRow: { flexDirection: 'row', gap: 12, marginHorizontal: 20, paddingVertical: 14 },
  skRowLine: { borderTopWidth: 1, borderTopColor: SITE.line },
  skWords: { flex: 1, gap: 9, paddingTop: 3 },
});
