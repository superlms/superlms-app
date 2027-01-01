import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useFocusLoad } from '../../hooks/useRefresh';
import { useLastLoaded } from '../../hooks/useLastLoaded';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { SubjectIcon } from '../subjects/subjectIcon';
import { SubjectsError, subjectStyles as look } from '../subjects/SubjectsScreen';
import { plural } from '../subjects/subjectsUi';
import {
  getExamSyllabusGroups,
  examErrorMessage,
  syllabusClassLabel,
  type ApiSyllabusGroup,
} from '../../api/examApi';
import type { Exam } from './examData';
import { CountCard, ExamPart, examStyles } from './examLook';
import { Words } from './examUi';

/**
 * Exam Syllabus, step two, in the website's look: how many subjects the exam
 * covers in one card, then the subjects in another — a student's class, or each of a teacher's classes and
 * subjects — each with how many chapters and topics it takes in. A subject
 * opens its chapters (ExamSyllabusChapters).
 *
 * A load — the first, a pull to refresh, Try again — draws the page as a
 * skeleton from the subjects it shows, those this exam had last time, those of
 * the last exam opened, or ordinary ones.
 */

export const groupKey = (g: ApiSyllabusGroup) => `${g.standard_id}-${g.section_id ?? 0}-${g.subject_id}`;

// "4 chapters · 12 topics"
const chaptersSize = (chapters: ApiSyllabusGroup['chapters']) => {
  const topics = chapters.reduce((sum, c) => sum + (c.topics?.length ?? 0), 0);
  return [plural(chapters.length, 'chapter'), topics > 0 ? plural(topics, 'topic') : null]
    .filter(Boolean)
    .join(' · ');
};

export const groupSize = (g: ApiSyllabusGroup) => chaptersSize(g.chapters);

const sampleGroup = (id: number, subject: string, chapters: string[][]): ApiSyllabusGroup => ({
  standard_id: -1,
  standard_name: 'Class 6',
  section_id: -1,
  section_name: 'A',
  subject_id: -id,
  subject_name: subject,
  subject_image: null,
  chapter_count: chapters.length,
  chapters: chapters.map(([name, ...topics], i) => ({
    id: -(id * 10 + i),
    name,
    description: null,
    order: i + 1,
    topics: topics.map((t, j) => ({ id: -(id * 100 + i * 10 + j), topic_name: t })),
  })),
});

// Ordinary subjects, for an exam never opened on this phone.
export const SAMPLE_GROUPS: ApiSyllabusGroup[] = [
  sampleGroup(1, 'English', [['Reading Comprehension', 'Unseen passage', 'Vocabulary'], ['Grammar', 'Tenses', 'Articles']]),
  sampleGroup(2, 'Mathematics', [['Numbers', 'Place value', 'Comparing numbers'], ['Geometry', 'Lines and angles', 'Shapes']]),
  sampleGroup(3, 'Science', [['Food and Health', 'Nutrients', 'Balanced diet'], ['Materials', 'Solids and liquids']]),
  sampleGroup(4, 'Social Science', [['Our Earth', 'Maps and globes', 'Landforms']]),
];

export const isGroupList = (v: ApiSyllabusGroup[] | null | undefined): v is ApiSyllabusGroup[] =>
  Array.isArray(v) && v.every(g => Array.isArray(g?.chapters));

//  (icon)  Mathematics                                   ›
//          Class 6 - A
//          4 chapters · 12 topics
const SubjectLine = ({
  group,
  teacher,
  first,
  skeleton,
  onPress,
}: {
  group: ApiSyllabusGroup;
  teacher: boolean;
  first: boolean;
  skeleton: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    style={[examStyles.row, !first && examStyles.rowLine]}
    activeOpacity={0.75}
    onPress={onPress}
    disabled={skeleton}
    accessibilityRole="button"
  >
    {skeleton ? <Skeleton width={42} height={42} radius={9} /> : <SubjectIcon image={group.subject_image} size={42} />}
    <View style={s.body}>
      <Words skeleton={skeleton} style={look.name} numberOfLines={2}>
        {group.subject_name || 'Subject'}
      </Words>
      {teacher && (
        <Words skeleton={skeleton} style={examStyles.strong} numberOfLines={1}>
          {syllabusClassLabel(group)}
        </Words>
      )}
      <Words skeleton={skeleton} style={look.meta} numberOfLines={1}>
        {groupSize(group)}
      </Words>
    </View>
    {!skeleton && <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={16} color={SITE.hint} />}
  </TouchableOpacity>
);

const ExamSyllabusSubjectsScreen = ({ navigation, route }: any) => {
  const exam: Exam = route.params.exam;
  const teacher = !!route.params?.teacher;
  const who = teacher ? 'teacher' : 'student';

  const [groups, setGroups] = useState<ApiSyllabusGroup[] | null>(null);
  // The skeleton shows on the first load, on a pull to refresh and on "Try
  // again"; coming back to the screen updates it in place.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastHere, rememberHere] = useLastLoaded<ApiSyllabusGroup[]>(`exam-syllabus:${who}:${exam.id}`);
  const [lastAny, rememberAny] = useLastLoaded<ApiSyllabusGroup[]>(`exam-syllabus:${who}`);

  const load = useCallback(
    async (showSkeleton = false) => {
      if (showSkeleton) setLoading(true);
      setError(null);
      try {
        const next = await getExamSyllabusGroups(exam.id);
        setGroups(next);
        rememberHere(next);
        if (next.length > 0) rememberAny(next);
      } catch (e: any) {
        console.log('[getExamSyllabusGroups] Error:', e?.response?.status, e?.message);
        setError(examErrorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [exam.id, rememberHere, rememberAny],
  );

  const reload = useCallback(() => load(true), [load]);

  useFocusLoad(() => load());

  // What the page is drawn from: while loading, what it last showed.
  const shown: ApiSyllabusGroup[] | null = loading
    ? groups ?? (isGroupList(lastHere) ? lastHere : isGroupList(lastAny) ? lastAny : SAMPLE_GROUPS)
    : groups;

  const renderPage = (list: ApiSyllabusGroup[], skeleton: boolean) => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[look.scroll, list.length === 0 && look.scrollEmpty]}
      // The skeleton stands in for the spinner.
      refreshControl={<AppRefreshControl refreshing={false} onRefresh={reload} />}
    >
      {list.length === 0 ? (
        <DocNoData
          icon="book-outline"
          title="No syllabus yet"
          subtitle={
            teacher
              ? 'What this exam covers in your subjects will appear here once the school sets it.'
              : 'What this exam covers will appear here once the school sets it.'
          }
          skeleton={skeleton}
        />
      ) : (
        <>
          <CountCard
            kicker="Exam syllabus"
            count={list.length}
            title={list.length === 1 ? 'subject' : 'subjects'}
            meta={chaptersSize(list.flatMap(g => g.chapters))}
            skeleton={skeleton}
          />
          <ExamPart skeleton={skeleton}>
            {list.map((g, i) => (
              <SubjectLine
                key={groupKey(g)}
                group={g}
                teacher={teacher}
                first={i === 0}
                skeleton={skeleton}
                onPress={() => navigation.navigate('ExamSyllabusChapters', { exam, group: g, teacher })}
              />
            ))}
          </ExamPart>
        </>
      )}
    </ScrollView>
  );

  const renderBody = () => {
    if (loading && shown) return renderPage(shown, true);

    if (!groups) {
      return <SubjectsError message={error ?? 'Something went wrong. Please try again.'} onRetry={reload} />;
    }

    return renderPage(groups, false);
  };

  return (
    <SitePage>
      <AttendanceHeader title={exam.name} onBack={() => navigation.goBack()} />
      {renderBody()}
    </SitePage>
  );
};

export default ExamSyllabusSubjectsScreen;

const s = StyleSheet.create({
  body: { flex: 1, gap: 2 },
});
