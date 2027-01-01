import React, { useState } from 'react';
import {
  Keyboard,
  Linking,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  TouchableOpacity,
  View,
  type TextInputProps,
} from 'react-native';
import moment from 'moment';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton, SkeletonText } from '../../components/Skeleton';
import { AppAlert } from '../../components/AppDialog';
import { OptionLabel } from '../../components/OptionRow';
import SavingButton from '../../components/SavingButton';
import { FONT_HEADING } from '../../utils/appFont';
import { QUIET_FILL, ROSE, ROSE_FILL, ROW_LINE } from '../fees/feesLook';
import { FieldName, formStyles } from '../homework/homeworkLook';
import { CARD_EDGE, SITE } from '../more/siteLook';
import { resolveFileUrl } from '../subjects/subjectsUi';
import type { Assignment, SubmissionStatus } from '../../api/assignmentApi';

/**
 * The pieces the Assignments screens share, in the website's look as Homework
 * and Exams are: how a date, a status and a file read, the white cards, an MCQ
 * and its options, and the form's fields. A piece a loading page needs takes
 * `skeleton` and is drawn the same way, as grey bars and boxes.
 */

// ── Dates ────────────────────────────────────────────────────────────────────
const parse = (dt?: string | null) => (dt ? moment(dt, ['YYYY-MM-DD HH:mm:ss', 'YYYY-MM-DD HH:mm', moment.ISO_8601]) : null);

// "Today, 2:50 PM", "Tomorrow, 9:00 AM", "22 Sep, 5:00 PM" (the year too when it isn't this one).
export const whenLabel = (dt?: string | null): string => {
  const m = parse(dt);
  if (!m || !m.isValid()) return '';
  const time = m.format('h:mm A');
  if (m.isSame(moment(), 'day')) return `Today, ${time}`;
  if (m.isSame(moment().add(1, 'day'), 'day')) return `Tomorrow, ${time}`;
  if (m.isSame(moment().subtract(1, 'day'), 'day')) return `Yesterday, ${time}`;
  return m.format(m.isSame(moment(), 'year') ? 'D MMM, h:mm A' : 'D MMM YYYY, h:mm A');
};

// "Due Today, 5:00 PM", or "Opens 23 Sep, 9:00 AM" for one yet to start.
export const dueLine = (a: Pick<Assignment, 'window_status' | 'start_date' | 'end_date'>): string =>
  a.window_status === 'upcoming' && a.start_date
    ? `Opens ${whenLabel(a.start_date)}`
    : a.end_date
    ? `Due ${whenLabel(a.end_date)}`
    : 'No due date';

// "Class 5 A"
export const classLabel = (a: Pick<Assignment, 'standard' | 'section'>) =>
  [a.standard, a.section].filter(Boolean).join(' ');

// "MCQ · 10 questions" / "Written · text or a file"
export const kindLabel = (a: Pick<Assignment, 'type' | 'question_count' | 'submission_mode'>) => {
  if (a.type === 'mcq') return `MCQ · ${a.question_count} question${a.question_count === 1 ? '' : 's'}`;
  const how = { text: 'answer in text', file: 'answer as a file', both: 'text and/or a file' }[a.submission_mode] ?? '';
  return how ? `Written · ${how}` : 'Written';
};

// "8/10"
export const num = (n: number) => String(Math.round(n * 100) / 100);

// ── Status ───────────────────────────────────────────────────────────────────
interface Standing {
  label: string;
  color: string;
  fill: string;
}

export const STATUS: Record<SubmissionStatus | 'pending', Standing> = {
  pending: { label: 'Not submitted', color: SITE.muted, fill: QUIET_FILL },
  submitted: { label: 'Submitted', color: SITE.teal700, fill: SITE.teal50 },
  reviewed: { label: 'Checked', color: SITE.white, fill: SITE.teal },
  approved: { label: 'Approved', color: SITE.white, fill: SITE.teal },
  rejected: { label: 'Rejected', color: ROSE, fill: ROSE_FILL },
};

export const UPCOMING: Standing = { label: 'Upcoming', color: SITE.muted, fill: QUIET_FILL };
export const TO_SUBMIT: Standing = { label: 'To submit', color: SITE.teal700, fill: SITE.teal50 };
export const HIDDEN: Standing = { label: 'Hidden', color: SITE.muted, fill: QUIET_FILL };
export const CLOSED: Standing = { label: 'Closed', color: SITE.muted, fill: QUIET_FILL };

/** Where an assignment or an answer stands, in a word or two. */
export const StandingPill = ({ standing, skeleton }: { standing: Standing; skeleton?: boolean }) =>
  skeleton ? (
    <Skeleton width={74} height={22} radius={11} />
  ) : (
    <View style={[s.pill, { backgroundColor: standing.fill }]}>
      <Text style={[s.pillText, { color: standing.color }]}>{standing.label}</Text>
    </View>
  );

// ── Text, or its skeleton ────────────────────────────────────────────────────
export const Words = ({
  skeleton,
  style,
  numberOfLines,
  children,
}: {
  skeleton?: boolean;
  style: StyleProp<TextStyle>;
  numberOfLines?: number;
  children: React.ReactNode;
}) =>
  skeleton ? (
    <SkeletonText style={style} numberOfLines={numberOfLines}>
      {children}
    </SkeletonText>
  ) : (
    <Text style={style} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );

// ── Cards ────────────────────────────────────────────────────────────────────
/** A white card, with a heading of its own and something at the heading's end. */
export const Part = ({
  title,
  end,
  skeleton,
  children,
}: {
  title?: string;
  end?: React.ReactNode;
  skeleton?: boolean;
  children: React.ReactNode;
}) => (
  <View style={[s.card, s.part]}>
    {!!title && (
      <View style={s.partHead}>
        <View style={s.grow}>
          <Words skeleton={skeleton} style={s.partTitle}>
            {title}
          </Words>
        </View>
        {end}
      </View>
    )}
    {children}
  </View>
);

/** Lines of facts, a hairline between them: "Due            Today, 5:00 PM". Those without a value are left out. */
export const Facts = ({ rows, skeleton }: { rows: [string, string | null | undefined][]; skeleton?: boolean }) => {
  const filled = rows.filter(([, v]) => !!v);
  if (filled.length === 0) return null;
  return (
    <View style={s.facts}>
      {filled.map(([label, value], i) => (
        <View key={label} style={[s.fact, i > 0 && s.line]}>
          <Words skeleton={skeleton} style={s.factLabel}>
            {label}
          </Words>
          <View style={s.factValueBox}>
            <Words skeleton={skeleton} style={s.factValue}>
              {value}
            </Words>
          </View>
        </View>
      ))}
    </View>
  );
};

/** A paragraph under a small name of its own: the instructions, a teacher's remark. */
export const Passage = ({ label, text, skeleton }: { label?: string; text: string; skeleton?: boolean }) => (
  <View style={s.passage}>
    {!!label && (
      <Words skeleton={skeleton} style={s.passageLabel}>
        {label}
      </Words>
    )}
    <Words skeleton={skeleton} style={s.passageText}>
      {text}
    </Words>
  </View>
);

/** A student's initials on a pale teal disc. */
export const Initials = ({ name, size, skeleton }: { name?: string | null; size: number; skeleton?: boolean }) =>
  skeleton ? (
    <Skeleton width={size} height={size} radius={size / 2} />
  ) : (
    <View style={[s.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[s.avatarText, { fontSize: Math.round(size * 0.35) }]}>
        {(name || '?')
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map(w => w[0]?.toUpperCase())
          .join('')}
      </Text>
    </View>
  );

// ── Buttons ──────────────────────────────────────────────────────────────────
/** The sign-in screens' button. */
export const MainButton = ({ label, busy, onPress }: { label: string; busy?: boolean; onPress: () => void }) => (
  <SavingButton label={label} busy={busy} onPress={onPress} style={s.main} textStyle={s.mainText} />
);

/** A quieter one beside or under it. */
export const SoftButton = ({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) => (
  <TouchableOpacity style={s.soft} activeOpacity={0.75} onPress={onPress} accessibilityRole="button">
    <VectorIcon iconSet="Ionicons" iconName={icon} size={17} color={SITE.teal700} />
    <Text style={s.softText}>{label}</Text>
  </TouchableOpacity>
);

// ── Files ────────────────────────────────────────────────────────────────────
// What a file is — Image, PDF or File — from its name or link; never its name.
export const fileKind = (nameOrUrl?: string | null, type?: string | null) => {
  const ext = (nameOrUrl ?? '').split('?')[0].split('.').pop()?.toLowerCase() ?? '';
  if (type?.startsWith('image/') || /^(jpe?g|png|gif|webp|heic|heif|bmp)$/.test(ext)) {
    return { label: 'Image', icon: 'image' };
  }
  if (type === 'application/pdf' || ext === 'pdf') return { label: 'PDF', icon: 'file-text' };
  return { label: 'File', icon: 'file' };
};

export const openFile = async (url?: string | null) => {
  const link = resolveFileUrl(url);
  if (!link) return;
  try {
    await Linking.openURL(link);
  } catch {
    AppAlert.alert('Error', 'Unable to open this file on this device.');
  }
};

/** A file in a row of its own: its kind, then an arrow when it opens, and a cross when it can be taken off. */
export const FileBox = ({
  name,
  type,
  sub,
  onPress,
  onRemove,
  skeleton,
}: {
  name?: string | null;
  type?: string | null;
  sub: string;
  onPress?: () => void;
  onRemove?: () => void;
  skeleton?: boolean;
}) => {
  const kind = fileKind(name, type);
  return (
    <TouchableOpacity
      style={[s.file, !skeleton && s.fileOn]}
      activeOpacity={0.7}
      disabled={skeleton || !onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${kind.label}, ${sub}`}
    >
      {skeleton ? (
        <Skeleton width={40} height={40} radius={20} />
      ) : (
        <View style={s.fileIcon}>
          <VectorIcon iconSet="Feather" iconName={kind.icon} size={18} color={SITE.teal700} />
        </View>
      )}
      <View style={s.grow}>
        <Words skeleton={skeleton} style={s.fileTitle}>
          {kind.label}
        </Words>
        <Words skeleton={skeleton} style={s.fileSub}>
          {sub}
        </Words>
      </View>
      {!skeleton && !!onPress && !onRemove && (
        <VectorIcon iconSet="Feather" iconName="external-link" size={15} color={SITE.hint} />
      )}
      {!skeleton && !!onRemove && (
        <TouchableOpacity
          style={s.fileRemove}
          hitSlop={8}
          activeOpacity={0.6}
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel="Remove attachment"
        >
          <VectorIcon iconSet="Ionicons" iconName="close" size={17} color={SITE.muted} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

/** The dashed row that adds a file, or changes the one above it. */
export const AttachBox = ({ title, sub, onPress }: { title: string; sub: string; onPress: () => void }) => (
  <TouchableOpacity
    style={s.file}
    activeOpacity={0.7}
    onPress={() => {
      Keyboard.dismiss();
      onPress();
    }}
    accessibilityRole="button"
  >
    <View style={s.fileIcon}>
      <VectorIcon iconSet="Ionicons" iconName="attach-outline" size={20} color={SITE.teal700} />
    </View>
    <View style={s.grow}>
      <Text style={s.fileTitle}>{title}</Text>
      <Text style={s.fileSub}>{sub}</Text>
    </View>
  </TouchableOpacity>
);

// ── MCQs ─────────────────────────────────────────────────────────────────────
/**
 * One question in a card: its number, what it is worth (or earned), the words
 * of it, and its options under them.
 */
export const QuestionCard = ({
  no,
  worth,
  text,
  note,
  skeleton,
  children,
}: {
  no: number;
  worth: string;
  text: string;
  note?: string | null;
  skeleton?: boolean;
  children: React.ReactNode;
}) => (
  <View style={[s.card, s.part]}>
    <View style={s.partHead}>
      {skeleton ? (
        <Skeleton width={38} height={26} radius={9} />
      ) : (
        <View style={s.no}>
          <Text style={s.noText}>{`Q${no}`}</Text>
        </View>
      )}
      <View style={s.grow} />
      <Words skeleton={skeleton} style={s.worth}>
        {worth}
      </Words>
    </View>
    <Words skeleton={skeleton} style={s.question}>
      {text}
    </Words>
    <View style={s.options}>{children}</View>
    {!!note && (
      <Words skeleton={skeleton} style={s.note}>
        {note}
      </Words>
    )}
  </View>
);

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

// idle: not chosen · picked: chosen while answering · right: chosen and correct ·
// wrong: chosen and not correct · answer: the correct one, not chosen.
export type OptionState = 'idle' | 'picked' | 'right' | 'wrong' | 'answer';

// Each state's ink, and the tint behind a chosen option.
const TONES: Record<Exclude<OptionState, 'idle'>, { ink: string; fill: string; chosen: boolean; mark?: string }> = {
  picked: { ink: SITE.teal, fill: SITE.teal50, chosen: true },
  right: { ink: SITE.teal, fill: SITE.teal50, chosen: true, mark: 'checkmark' },
  answer: { ink: SITE.teal, fill: SITE.white, chosen: false, mark: 'checkmark' },
  wrong: { ink: ROSE, fill: ROSE_FILL, chosen: true, mark: 'close' },
};

export const OptionRow = ({
  index,
  text,
  state,
  onPress,
  skeleton,
}: {
  index: number;
  text: string;
  state: OptionState;
  onPress?: () => void;
  skeleton?: boolean;
}) => {
  const tone = state === 'idle' ? null : TONES[state];

  return (
    <TouchableOpacity
      style={[s.option, !skeleton && tone && { borderColor: tone.ink, backgroundColor: tone.fill }]}
      activeOpacity={0.7}
      disabled={!onPress || skeleton}
      onPress={onPress}
      accessibilityRole={onPress ? 'radio' : undefined}
      accessibilityState={onPress ? { checked: state === 'picked' } : undefined}
    >
      {skeleton ? (
        <Skeleton width={28} height={28} radius={14} />
      ) : (
        <View style={[s.letter, tone && { borderColor: tone.ink }, tone?.chosen && { backgroundColor: tone.ink }]}>
          <Text style={[s.letterText, tone && { color: tone.chosen ? SITE.white : tone.ink }]}>
            {LETTERS[index] ?? String(index + 1)}
          </Text>
        </View>
      )}
      <View style={s.grow}>
        <Words skeleton={skeleton} style={s.optionText}>
          {text}
        </Words>
      </View>
      {!skeleton && !!tone?.mark && <VectorIcon iconSet="Ionicons" iconName={tone.mark} size={18} color={tone.ink} />}
    </TouchableOpacity>
  );
};

// ── The form's fields ────────────────────────────────────────────────────────
/** A field that opens a sheet, its name across the top edge as on the typed ones. */
export const PickField = ({
  label,
  value,
  note,
  placeholder = 'Select',
  icon = 'chevron-down',
  tight,
  onPress,
}: {
  label: string;
  value?: string | null;
  /** Small, in brackets after the value. */
  note?: string | null;
  placeholder?: string;
  icon?: string;
  /** Two in a row: less room at the sides. */
  tight?: boolean;
  onPress: () => void;
}) => (
  <View style={formStyles.wrap}>
    <TouchableOpacity
      style={[formStyles.field, !!value && formStyles.fieldOn, s.pick, tight && s.pickTight]}
      activeOpacity={0.7}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value || 'not chosen'}`}
    >
      <OptionLabel
        label={value || placeholder}
        note={value ? note : null}
        style={[s.pickText, !value && s.pickEmpty]}
        numberOfLines={1}
      />
      <VectorIcon iconSet="Ionicons" iconName={icon} size={16} color={value ? SITE.teal700 : SITE.hint} />
    </TouchableOpacity>
    <FieldName label={label} on={!!value} />
  </View>
);

/** A field of one line, for a number. */
export const LineField = ({ label, ...rest }: TextInputProps & { label: string }) => {
  const [focused, setFocused] = useState(false);
  const filled = !!rest.value;
  return (
    <View style={formStyles.wrap}>
      <TextInput
        {...rest}
        placeholderTextColor={SITE.hint}
        selectionColor={SITE.teal}
        cursorColor={SITE.teal}
        style={[formStyles.field, (filled || focused) && formStyles.fieldOn]}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      <FieldName label={label} on={filled} />
    </View>
  );
};

/** A few choices as pills, the chosen one teal. */
export function Choices<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  return (
    <View style={s.choices}>
      {options.map(o => {
        const on = o.key === value;
        return (
          <TouchableOpacity
            key={o.key}
            style={[s.choice, on && s.choiceOn]}
            activeOpacity={0.75}
            onPress={() => onChange(o.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
          >
            <Text style={[s.choiceText, on && s.choiceTextOn]}>{o.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/** The heading of a list of cards, and the words every page shares. */
export const assignmentStyles = StyleSheet.create({
  grow: { flex: 1 },
  title: {
    fontFamily: FONT_HEADING,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: SITE.ink,
  },
  meta: { fontSize: 12.5, lineHeight: 17, color: SITE.muted },
  note: { fontSize: 13, lineHeight: 19, color: SITE.muted },
});

const s = StyleSheet.create({
  grow: { flex: 1 },
  line: { borderTopWidth: 1, borderTopColor: ROW_LINE },

  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  pillText: { fontSize: 11.5, lineHeight: 16, fontWeight: '600' },

  // Cards
  card: {
    borderRadius: 20,
    ...CARD_EDGE,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },
  part: { padding: 16, gap: 12 },
  partHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  partTitle: {
    fontFamily: FONT_HEADING,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },

  // The card's own padding stands above the first line and under the last.
  facts: { marginVertical: -4 },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 10 },
  factLabel: { fontSize: 13.5, lineHeight: 20, color: SITE.muted },
  factValueBox: { flexShrink: 1 },
  factValue: { fontSize: 14, lineHeight: 20, fontWeight: '600', textAlign: 'right', color: SITE.ink },

  passage: { gap: 3 },
  passageLabel: { fontSize: 12.5, lineHeight: 17, fontWeight: '600', color: SITE.muted },
  passageText: { fontSize: 14, lineHeight: 22, color: SITE.text },

  avatar: { alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal50 },
  avatarText: { fontFamily: FONT_HEADING, fontWeight: '800', color: SITE.teal700 },

  // Buttons
  main: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal },
  mainText: { fontSize: 16, fontWeight: '600', color: SITE.white },
  soft: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 18,
    borderRadius: 23,
    backgroundColor: SITE.teal50,
  },
  softText: { fontSize: 14, fontWeight: '600', color: SITE.teal700 },

  // Files
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  fileOn: { borderStyle: 'solid', borderColor: SITE.teal },
  fileIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  fileTitle: { fontSize: 14, lineHeight: 19, fontWeight: '600', color: SITE.ink },
  fileSub: { marginTop: 1, fontSize: 12.5, lineHeight: 17, color: SITE.muted },
  fileRemove: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QUIET_FILL,
  },

  // An MCQ
  no: { height: 26, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 9, backgroundColor: SITE.teal50 },
  noText: { fontFamily: FONT_HEADING, fontSize: 13, fontWeight: '800', color: SITE.teal700 },
  worth: { fontSize: 12.5, lineHeight: 17, fontWeight: '500', color: SITE.muted },
  question: { fontSize: 15, lineHeight: 22, fontWeight: '600', color: SITE.ink },
  options: { gap: 8 },
  note: { fontSize: 12.5, lineHeight: 17, color: SITE.muted },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
  },
  letter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: SITE.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: { fontSize: 12.5, fontWeight: '700', color: SITE.muted },
  optionText: { fontSize: 14, lineHeight: 20, color: SITE.text },

  // Fields
  pick: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickTight: { paddingHorizontal: 14, gap: 6 },
  pickText: { flex: 1, fontSize: 15, color: SITE.ink },
  pickEmpty: { color: SITE.hint },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  choiceOn: { borderColor: SITE.teal, backgroundColor: SITE.teal },
  choiceText: { fontSize: 13.5, fontWeight: '600', color: SITE.muted },
  choiceTextOn: { color: SITE.white },
});
