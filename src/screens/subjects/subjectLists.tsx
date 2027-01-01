import React, { useCallback, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton, SkeletonIcon, SkeletonText } from '../../components/Skeleton';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { theme, onThemeChange } from '../../utils/theme';
import {
  getStudentSubjects,
  getTeacherSubjects,
  getChapters,
  contentErrorMessage,
  type StudentSubject,
  type SyllabusChapter,
  type TeacherCombo,
} from '../../api/contentApi';
import { plural } from './subjectsUi';
import { SubjectIcon } from './subjectIcon';

/**
 * A subject as a plain row, and the loading of a student's subjects and a
 * teacher's class-and-subject pairs. Subjects draws them in SubjectsScreen and
 * TeacherSubjectsScreen, Syllabus and Study Content in subjectPages.
 */

// ── One subject ──────────────────────────────────────────────────────────────
//   (icon)  English                                          >
//           10 chapters · 24 topics
// Without onPress the row opens nothing, and has no arrow.
export const SubjectRow = ({
  image,
  title,
  meta,
  isLast,
  onPress,
  trailing,
  skeleton,
}: {
  image?: string | null;
  title: string;
  meta?: string | null;
  isLast: boolean;
  onPress?: () => void;
  /** Shown at the row's end, before any arrow — a subject's score, say. */
  trailing?: React.ReactNode;
  /** The icon a grey tile, the name and size bars as long as their words. */
  skeleton?: boolean;
}) => {
  const Line = skeleton ? SkeletonText : Text;
  const body = (
    <>
      {skeleton ? <Skeleton width={30} height={30} radius={6} /> : <SubjectIcon image={image} size={30} />}

      <View style={s.body}>
        <Line style={s.name} numberOfLines={1}>
          {title}
        </Line>
        {!!meta && (
          <Line style={s.meta} numberOfLines={1}>
            {meta}
          </Line>
        )}
      </View>

      {trailing}

      {!!onPress &&
        (skeleton ? (
          <SkeletonIcon iconName="chevron-forward" size={13} />
        ) : (
          <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={13} color={theme.colors.textMuted} />
        ))}
    </>
  );

  return onPress ? (
    <TouchableOpacity
      style={[s.row, !isLast && s.rowDivider]}
      activeOpacity={0.6}
      onPress={onPress}
      disabled={skeleton}
    >
      {body}
    </TouchableOpacity>
  ) : (
    <View style={[s.row, !isLast && s.rowDivider]}>{body}</View>
  );
};

// ── A student's subjects ─────────────────────────────────────────────────────
export interface SubjectWithChapters extends StudentSubject {
  chapters: SyllabusChapter[];
}

// "10 chapters · 24 topics", or "No chapters yet".
export const chapterSize = (chapters: SyllabusChapter[]) => {
  if (chapters.length === 0) return 'No chapters yet';
  const topics = chapters.reduce((sum, c) => sum + c.topics.length, 0);
  return [plural(chapters.length, 'chapter'), topics > 0 ? plural(topics, 'topic') : null]
    .filter(Boolean)
    .join(' · ');
};

/** A student's subjects with their chapters, fetched each time the screen is opened. */
export const useStudentSubjects = () => {
  const [subjects, setSubjects] = useState<SubjectWithChapters[]>([]);
  const [loading, setLoading] = useState(true);
  // The list on screen came from the school.
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Subjects + all of the student's chapters (auto-scoped to their class),
      // then group the chapters under each subject for the counts.
      const [subs, chapters] = await Promise.all([getStudentSubjects(), getChapters({})]);
      const bySubject = new Map<number, SyllabusChapter[]>();
      chapters.forEach(c => {
        if (c.subjectId == null) return;
        const list = bySubject.get(c.subjectId) ?? [];
        list.push(c);
        bySubject.set(c.subjectId, list);
      });
      setSubjects(subs.map(sub => ({ ...sub, chapters: bySubject.get(sub.id) ?? [] })));
      setLoaded(true);
    } catch (e: any) {
      console.log('[StudentSubjectList] Error:', e?.response?.status, e?.message);
      setError(contentErrorMessage(e));
      setSubjects([]);
      setLoaded(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const { refreshing, onRefresh } = useRefresh(load);

  useFocusLoad(load);

  return { subjects, loading, loaded, error, load, refreshing, onRefresh };
};

// ── A teacher's class-and-subject pairs ──────────────────────────────────────
/** A teacher's class-and-subject pairs, fetched each time the screen is opened. */
export const useTeacherSubjects = () => {
  const [combos, setCombos] = useState<TeacherCombo[]>([]);
  const [loading, setLoading] = useState(true);
  // The list on screen came from the school.
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCombos(await getTeacherSubjects());
      setLoaded(true);
    } catch (e: any) {
      console.log('[TeacherSubjectList] Error:', e?.response?.status, e?.message);
      setError(contentErrorMessage(e));
      setCombos([]);
      setLoaded(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const { refreshing, onRefresh } = useRefresh(load);

  useFocusLoad(load);

  return { combos, loading, loaded, error, load, refreshing, onRefresh };
};

const __mk_s = () => StyleSheet.create({
  // Row — the subject's own coloured icon tile, then its name and size
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  body: { flex: 1, gap: 3 },
  name: { fontSize: 15, fontWeight: '500', color: theme.colors.textPrimary },
  meta: { fontSize: 13, color: theme.colors.textSecondary },
});

// Themed stylesheets — rebuilt on light/dark toggle.
let s = __mk_s();
onThemeChange(() => { s = __mk_s(); });
