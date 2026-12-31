import React, { forwardRef, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, type TextInputProps } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { FONT_HEADING } from '../../utils/appFont';
import { quietCaps } from '../../utils/quietCaps';
import type { HomeworkItem } from '../../api/homeworkApi';
import { SITE } from '../more/siteLook';
import { SubjectIcon } from '../subjects/subjectIcon';
import { Glyph, Words, dayKey, dayTitle, openFile, recentDays, todayKey } from './homeworkUi';

/**
 * The student's and teacher's Homework in the sign-in screens' look (user's ask
 * of 2026-12-28), as Attendance and Subjects are: the last fortnight as rounded
 * days, the chosen day in one white card, then a card per homework. The admin's
 * homework pages keep the plain rows of homeworkUi.
 *
 * Every piece a loading page needs takes `skeleton` and is drawn the same way,
 * as grey bars and boxes.
 */

const ROW_LINE = '#edf2f0';
const ROSE = '#d02c4c';

// ── Days ─────────────────────────────────────────────────────────────────────
// The chosen day is filled teal; today, when it is not the chosen one, is ringed.
// A day with homework carries a dot. It opens scrolled to its end, where today is.
export const HomeworkDays = ({
  selected,
  onSelect,
  marked,
}: {
  selected: string;
  onSelect: (key: string) => void;
  marked: Set<string>;
}) => {
  const ref = useRef<ScrollView>(null);
  const today = todayKey();

  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      // A horizontal ScrollView grows to fill a column by default.
      style={s.stripBar}
      contentContainerStyle={s.strip}
      onContentSizeChange={() => ref.current?.scrollToEnd({ animated: false })}
    >
      {recentDays().map(d => {
        const key = dayKey(d);
        const on = key === selected;
        const isToday = key === today;
        const has = marked.has(key);
        return (
          <TouchableOpacity
            key={key}
            activeOpacity={0.75}
            onPress={() => onSelect(key)}
            style={[s.day, isToday && s.dayToday, on && s.dayOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${d.format('dddd, D MMMM')}${has ? ', has homework' : ''}`}
          >
            <Text style={[s.dayName, on && s.dayNameOn]}>{d.format('ddd')}</Text>
            <Text style={[s.dayNum, isToday && s.dayNumToday, on && s.dayNumOn]}>{d.format('D')}</Text>
            <View style={[s.dot, has && (on ? s.dotOn : s.dotHas)]} />
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

// ── The chosen day: its date, what was set, and how much of it is done ───────
export const DayCard = ({
  day,
  line,
  done,
  total,
  skeleton,
}: {
  day: string;
  line: string;
  /** A student's: how many of the day's tasks are complete. A teacher's has no bar. */
  done?: number;
  total: number;
  skeleton?: boolean;
}) => {
  const share = done == null || total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <View style={[s.card, s.dayCard]}>
      <View style={s.dayHead}>
        <View style={s.fill}>
          <Words skeleton={skeleton} style={s.dayTitle}>{dayTitle(day)}</Words>
          <Words skeleton={skeleton} style={s.dayLine}>{line}</Words>
        </View>
        {done != null && <Words skeleton={skeleton} style={s.share}>{`${share}%`}</Words>}
      </View>
      {done != null && (
        <View style={s.bar}>
          {!skeleton && <View style={[s.barFill, { width: `${share}%` }]} />}
        </View>
      )}
    </View>
  );
};

/** Over a student's finished homework. */
export const HomeworkSection = ({ title, skeleton }: { title: string; skeleton?: boolean }) => (
  <Words skeleton={skeleton} style={s.section}>{title}</Words>
);

// ── One homework ─────────────────────────────────────────────────────────────
//  [icon]  Mathematics                            09:00 – 09:45 AM
//          Ms. Patel              (a teacher's: 10th (A))
//  Chapter 3 exercise
//  Solve questions 1 to 10, showing every step.
//  ─────────────────────────────────────────────────────────────
//  [ View image ]                                 [ ✓ Mark complete ]
export const HomeworkCard = ({
  hw,
  who,
  period,
  done,
  actions,
  onPreviewImage,
  skeleton,
}: {
  hw: HomeworkItem;
  /** Under the subject: a student's teacher, a teacher's class. */
  who?: string | null;
  period?: string | null;
  /** Completed: the title and task in quieter ink. */
  done?: boolean;
  /** At the foot, on the right. */
  actions?: React.ReactNode;
  onPreviewImage: (url: string) => void;
  skeleton?: boolean;
}) => {
  const subject = quietCaps(hw.subject?.name) || 'Homework';
  const desc = hw.description?.trim();
  const isImage = hw.file_type === 'image';
  const hasFile = !!hw.file_url;

  return (
    <View style={[s.card, s.task]}>
      <View style={s.taskHead}>
        {skeleton ? (
          <Skeleton width={42} height={42} radius={hw.subject_image ? 8 : 14} />
        ) : hw.subject_image ? (
          <SubjectIcon image={hw.subject_image} size={42} />
        ) : (
          <View style={s.tile}>
            <Text style={s.tileText}>{Array.from(subject)[0]?.toUpperCase()}</Text>
          </View>
        )}
        <View style={s.fill}>
          <View style={s.subjectLine}>
            <View style={s.fill}>
              <Words skeleton={skeleton} style={s.subject}>{subject}</Words>
            </View>
            {!!period && (
              <View style={s.time}>
                <Glyph skeleton={skeleton} iconName="time-outline" size={13} color={SITE.teal700} />
                <Words skeleton={skeleton} style={s.timeText}>{period}</Words>
              </View>
            )}
          </View>
          {!!who && <Words skeleton={skeleton} style={s.who}>{who}</Words>}
        </View>
      </View>

      <View style={s.words}>
        <Words skeleton={skeleton} style={[s.title, done && s.titleDone]}>{quietCaps(hw.title)}</Words>
        {!!desc && <Words skeleton={skeleton} style={[s.desc, done && s.descDone]}>{desc}</Words>}
      </View>

      {(hasFile || !!actions) && (
        <View style={s.foot}>
          {hasFile &&
            (skeleton ? (
              <Skeleton width={112} height={36} radius={18} />
            ) : (
              <TouchableOpacity
                style={s.file}
                activeOpacity={0.7}
                onPress={() => (isImage ? onPreviewImage(hw.file_url!) : openFile(hw.file_url))}
                accessibilityRole="button"
              >
                <VectorIcon
                  iconSet="Ionicons"
                  iconName={isImage ? 'image-outline' : 'document-attach-outline'}
                  size={15}
                  color={SITE.teal700}
                />
                <Text style={s.fileText}>{isImage ? 'View image' : 'Open file'}</Text>
              </TouchableOpacity>
            ))}
          <View style={s.fill} />
          {actions}
        </View>
      )}
    </View>
  );
};

/** A student's button on a homework: to mark it complete, or that it is. */
export const CompleteButton = ({ done, onPress, skeleton }: { done: boolean; onPress?: () => void; skeleton?: boolean }) => {
  if (skeleton) return <Skeleton width={done ? 100 : 128} height={36} radius={18} />;
  if (done) {
    return (
      <View style={s.doneRow}>
        <VectorIcon iconSet="Ionicons" iconName="checkmark-circle" size={18} color={SITE.teal} />
        <Text style={s.doneText}>Completed</Text>
      </View>
    );
  }
  return (
    <TouchableOpacity style={s.complete} activeOpacity={0.85} hitSlop={4} onPress={onPress} accessibilityRole="button">
      <VectorIcon iconSet="Ionicons" iconName="checkmark" size={16} color={SITE.white} />
      <Text style={s.completeText}>Mark complete</Text>
    </TouchableOpacity>
  );
};

/** A teacher's edit and delete. */
export const HomeworkActions = ({
  onEdit,
  onDelete,
  skeleton,
}: {
  /** Not given once the homework's day is over: only delete is left. */
  onEdit?: () => void;
  onDelete: () => void;
  skeleton?: boolean;
}) =>
  skeleton ? (
    <View style={s.rounds}>
      {!!onEdit && <Skeleton width={36} height={36} radius={18} />}
      <Skeleton width={36} height={36} radius={18} />
    </View>
  ) : (
    <View style={s.rounds}>
      {!!onEdit && (
        <TouchableOpacity style={s.round} activeOpacity={0.7} hitSlop={4} onPress={onEdit} accessibilityRole="button" accessibilityLabel="Edit homework">
          <VectorIcon iconSet="Ionicons" iconName="create-outline" size={17} color={SITE.teal700} />
        </TouchableOpacity>
      )}
      <TouchableOpacity style={[s.round, s.roundRose]} activeOpacity={0.7} hitSlop={4} onPress={onDelete} accessibilityRole="button" accessibilityLabel="Delete homework">
        <VectorIcon iconSet="Ionicons" iconName="trash-outline" size={16} color={ROSE} />
      </TouchableOpacity>
    </View>
  );

// ── Nothing to show, or a load that failed ───────────────────────────────────
export const HomeworkNote = ({
  icon,
  kicker,
  title,
  text,
  action,
  onAction,
  skeleton,
}: {
  icon: string;
  /** The day it is about. */
  kicker?: string;
  title: string;
  text?: string;
  action?: string;
  onAction?: () => void;
  skeleton?: boolean;
}) => (
  <View style={[s.card, s.note]}>
    {skeleton ? (
      <Skeleton width={60} height={60} radius={30} />
    ) : (
      <View style={s.noteIcon}>
        <VectorIcon iconSet="Ionicons" iconName={icon} size={26} color={SITE.teal700} />
      </View>
    )}
    <View style={s.noteWords}>
      {!!kicker && <Words skeleton={skeleton} style={s.noteKicker}>{kicker}</Words>}
      <Words skeleton={skeleton} style={s.noteTitle}>{title}</Words>
      {!!text && <Words skeleton={skeleton} style={s.noteText}>{text}</Words>}
    </View>
    {!!action &&
      (skeleton ? (
        <Skeleton width={136} height={42} radius={21} />
      ) : (
        <TouchableOpacity style={s.noteButton} activeOpacity={0.85} onPress={onAction} accessibilityRole="button">
          <Text style={s.noteButtonText}>{action}</Text>
        </TouchableOpacity>
      ))}
  </View>
);

// ── The form's fields ────────────────────────────────────────────────────────
/** A field as the sign-in screens have them, its name set in its edge — here tall enough for its text. */
export const FormField = forwardRef<TextInput, TextInputProps & { label: string; tall?: boolean }>(
  ({ label, tall, style, onFocus, onBlur, ...rest }, ref) => {
    const [focused, setFocused] = useState(false);
    const filled = !!rest.value;
    return (
      <View style={formStyles.wrap}>
        <TextInput
          ref={ref}
          {...rest}
          multiline
          scrollEnabled={false}
          textAlignVertical="top"
          placeholderTextColor={SITE.hint}
          selectionColor={SITE.teal}
          cursorColor={SITE.teal}
          style={[formStyles.field, tall && formStyles.tall, (filled || focused) && formStyles.fieldOn, style]}
          onFocus={e => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlur?.(e);
          }}
        />
        <FieldName label={label} on={filled} />
      </View>
    );
  },
);

export const FieldName = ({ label, on }: { label: string; on?: boolean }) => (
  <Text style={[formStyles.name, on && formStyles.nameOn]} numberOfLines={1}>
    {label}
  </Text>
);

export const formStyles = StyleSheet.create({
  // Room over the field for its name, which sits across the top edge.
  wrap: { paddingTop: 7 },
  field: {
    minHeight: 54,
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 27,
    borderWidth: 1.5,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
    fontSize: 15,
    color: SITE.ink,
  },
  fieldOn: { borderColor: SITE.teal },
  tall: { minHeight: 140, borderRadius: 24, lineHeight: 22 },
  name: {
    position: 'absolute',
    top: 1,
    left: 18,
    paddingHorizontal: 6,
    backgroundColor: SITE.white,
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '600',
    color: SITE.label,
  },
  nameOn: { color: SITE.teal700 },
});

const s = StyleSheet.create({
  fill: { flex: 1 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },

  // Days
  stripBar: { flexGrow: 0 },
  strip: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14, gap: 8 },
  day: {
    width: 50,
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
  dayCard: { padding: 16, gap: 14 },
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dayTitle: { fontFamily: FONT_HEADING, fontSize: 17, lineHeight: 23, fontWeight: '800', letterSpacing: -0.4, color: SITE.ink },
  dayLine: { marginTop: 2, fontSize: 12.5, lineHeight: 17, color: SITE.muted },
  share: { fontFamily: FONT_HEADING, fontSize: 26, lineHeight: 32, fontWeight: '800', letterSpacing: -0.8, color: SITE.teal },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: SITE.teal100 },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: SITE.teal },
  section: { marginTop: 6, marginLeft: 4, fontFamily: FONT_HEADING, fontSize: 16, fontWeight: '700', letterSpacing: -0.3, color: SITE.ink },

  // One homework
  task: { padding: 16, gap: 12 },
  taskHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  tile: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal100 },
  tileText: { fontFamily: FONT_HEADING, fontSize: 18, fontWeight: '800', color: SITE.teal700 },
  subject: { fontSize: 14, lineHeight: 19, fontWeight: '600', color: SITE.ink },
  who: { marginTop: 1, fontSize: 12.5, lineHeight: 17, color: SITE.muted },
  // The time keeps its width; a long subject wraps beside it.
  subjectLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  time: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timeText: { fontSize: 12, lineHeight: 19, fontWeight: '500', color: SITE.teal700 },
  words: { gap: 5 },
  title: { fontFamily: FONT_HEADING, fontSize: 16.5, lineHeight: 22, fontWeight: '700', letterSpacing: -0.3, color: SITE.ink },
  titleDone: { color: SITE.muted },
  desc: { fontSize: 13.5, lineHeight: 20, color: SITE.text },
  descDone: { color: SITE.muted },
  foot: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: ROW_LINE,
  },
  file: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    borderRadius: 18,
    backgroundColor: SITE.teal50,
  },
  fileText: { fontSize: 13, fontWeight: '600', color: SITE.teal700 },
  complete: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: 11,
    paddingRight: 14,
    borderRadius: 18,
    backgroundColor: SITE.teal,
  },
  completeText: { fontSize: 13, fontWeight: '600', color: SITE.white },
  doneRow: { height: 36, flexDirection: 'row', alignItems: 'center', gap: 5 },
  doneText: { fontSize: 13, fontWeight: '600', color: SITE.teal700 },
  rounds: { flexDirection: 'row', gap: 8 },
  round: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal50 },
  roundRose: { backgroundColor: '#fdeef1' },

  // A note
  note: { alignItems: 'center', gap: 14, paddingHorizontal: 24, paddingVertical: 32 },
  noteIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal50 },
  noteWords: { alignItems: 'center', gap: 4 },
  noteKicker: { fontSize: 12.5, fontWeight: '500', color: SITE.muted },
  noteTitle: { fontFamily: FONT_HEADING, fontSize: 18, lineHeight: 24, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center', color: SITE.ink },
  noteText: { fontSize: 13.5, lineHeight: 20, textAlign: 'center', color: SITE.muted },
  noteButton: { height: 42, justifyContent: 'center', paddingHorizontal: 22, borderRadius: 21, backgroundColor: SITE.teal },
  noteButtonText: { fontSize: 14, fontWeight: '600', color: SITE.white },
});
