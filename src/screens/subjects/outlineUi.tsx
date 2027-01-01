import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { SkeletonIcon, SkeletonText } from '../../components/Skeleton';
import { theme, onThemeChange } from '../../utils/theme';
import { quietCaps } from '../../utils/quietCaps';
import { getChapters, type SyllabusChapter, type TeacherCombo } from '../../api/contentApi';
import { plural } from './subjectsUi';

/**
 * What a teacher's class-and-subject pair is called, and a chapter as a row on
 * a hairline, as the admin's Exam Syllabus lists them. Syllabus and Study
 * Content draw their chapters in the website's look (chapterOutline).
 */

// "10th A" — the class half of a teacher's class-and-subject pair.
export const comboClass = (c: TeacherCombo) =>
  [c.standardName, c.sectionName].filter(Boolean).join(' ');

// "Mathematics · 10th A"
export const comboLabel = (c: TeacherCombo) => {
  const cls = comboClass(c);
  return cls ? `${c.subjectName} · ${cls}` : c.subjectName;
};

export const comboChapters = (c: TeacherCombo) =>
  getChapters({ standard_id: c.standardId, section_id: c.sectionId, subject_id: c.subjectId });

// The chapter number column and the gap after it — topics line up with the
// chapter's name by adding the two.
const NO_COL = 24;
const GAP = 14;

// ── Chapter ──────────────────────────────────────────────────────────────────
//   1   Motion and Laws                                    ⌄
//       3 topics
//       Introduction to Motion · Newton's Laws · Friction
export const ChapterRow = ({
  number,
  chapter,
  open,
  onToggle,
  isLast,
  expandable,
  trailing,
  showDescription,
  skeleton,
  hideTopics,
  children,
}: {
  number: number;
  chapter: SyllabusChapter;
  open: boolean;
  onToggle: () => void;
  isLast: boolean;
  /** Defaults to "has topics": a chapter with nothing in it does not offer to open. */
  expandable?: boolean;
  /** Replaces the chevron — a spinner while the chapter is being changed. */
  trailing?: React.ReactNode;
  /** The chapter's description under its name — only where it is being edited. */
  showDescription?: boolean;
  /** What the chapter opens onto; its topics on one line, dot-separated, by default. */
  children?: React.ReactNode;
  /** Every line a bar as long as its words, the arrow a grey box. */
  skeleton?: boolean;
  /** The syllabus without topics: no topic count, and nothing to open onto but what `children` brings. */
  hideTopics?: boolean;
}) => {
  const count = chapter.topics.length;
  const canOpen = expandable ?? (hideTopics ? false : count > 0);
  const Line = skeleton ? SkeletonText : Text;

  return (
    <View style={[!isLast && s.rowDivider]}>
      <TouchableOpacity style={s.chapter} activeOpacity={0.6} onPress={onToggle} disabled={!canOpen || skeleton}>
        <Line style={s.chapterNo}>{number}</Line>
        <View style={s.body}>
          <Line style={s.chapterName}>{quietCaps(chapter.name)}</Line>
          {showDescription && !!chapter.description && (
            <Text style={s.chapterDesc} numberOfLines={open ? undefined : 1}>
              {chapter.description}
            </Text>
          )}
          {!hideTopics && <Line style={s.meta}>{count > 0 ? plural(count, 'topic') : 'No topics yet'}</Line>}
        </View>
        {trailing ??
          (canOpen &&
            (skeleton ? (
              <SkeletonIcon iconName={open ? 'chevron-up' : 'chevron-down'} size={16} style={s.chevron} />
            ) : (
              <VectorIcon
                iconSet="Ionicons"
                iconName={open ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={theme.colors.textMuted}
                style={s.chevron}
              />
            )))}
      </TouchableOpacity>

      {open && canOpen && (
        <View style={s.topics}>
          {children ??
            (!hideTopics && (
              <Line style={s.topicsInline}>
                {chapter.topics.map(topic => quietCaps(topic.name)).join('  ·  ')}
              </Line>
            ))}
        </View>
      )}
    </View>
  );
};

const __mk_s = () => StyleSheet.create({
  // Chapters
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.border },
  chapter: { flexDirection: 'row', alignItems: 'flex-start', gap: GAP, paddingVertical: 14 },
  chapterNo: { width: NO_COL, fontSize: 15, fontWeight: '600', lineHeight: 20, color: theme.colors.textMuted },
  body: { flex: 1, gap: 3 },
  chapterName: { fontSize: 15, fontWeight: '500', lineHeight: 20, color: theme.colors.textPrimary },
  chapterDesc: { fontSize: 13, lineHeight: 19, color: theme.colors.textSecondary },
  meta: { fontSize: 12, color: theme.colors.textMuted },
  chevron: { marginTop: 2 },

  // Topics, set in under the chapter's name
  topics: { marginLeft: NO_COL + GAP, paddingBottom: 12 },
  topicsInline: { fontSize: 14, lineHeight: 22, color: theme.colors.textSecondary },
});

// Themed stylesheets — rebuilt on light/dark toggle.
let s = __mk_s();
onThemeChange(() => { s = __mk_s(); });
