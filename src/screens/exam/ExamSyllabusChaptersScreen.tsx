import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useFocusLoad } from '../../hooks/useRefresh';
import { quietCaps } from '../../utils/quietCaps';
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
  type ApiSyllabusChapter,
  type ApiSyllabusGroup,
} from '../../api/examApi';
import type { Exam } from './examData';
import { ExamPart, NumberTile, examStyles } from './examLook';
import { Words } from './examUi';
import { groupKey, groupSize } from './ExamSyllabusSubjectsScreen';

/**
 * Exam Syllabus, step three: the chapters one subject's exam covers, laid out
 * as View Syllabus is — its icon, name and size in one card, then the chapters
 * numbered in another, each opening onto its topics.
 *
 * Route params:
 *   exam    – the exam
 *   group   – the class, section and subject, with its chapters, from step two
 *   teacher – true for a teacher, whose page names the class
 *
 * A load — the first, a pull to refresh, Try again — draws the page as a
 * skeleton from the chapters it shows (on the first, those step two passed).
 */

//  [1]  Motion and Laws                                  ⌄
//       3 topics
//       Introduction to Motion · Newton's Laws · Friction
// A chapter with no topics has nothing to open onto.
const ChapterLine = ({
  number,
  chapter,
  open,
  skeleton,
  onToggle,
}: {
  number: number;
  chapter: ApiSyllabusChapter;
  open: boolean;
  skeleton: boolean;
  onToggle: () => void;
}) => {
  const topics = chapter.topics ?? [];
  const canOpen = topics.length > 0;
  return (
    <View style={number > 1 && examStyles.rowLine}>
      <TouchableOpacity
        style={s.chapter}
        activeOpacity={0.7}
        onPress={onToggle}
        disabled={!canOpen || skeleton}
        accessibilityRole={canOpen ? 'button' : undefined}
        accessibilityState={canOpen ? { expanded: open } : undefined}
      >
        <NumberTile n={number} skeleton={skeleton} />
        <View style={s.chapterText}>
          <Words skeleton={skeleton} style={s.chapterName}>
            {quietCaps(chapter.name)}
          </Words>
          <Words skeleton={skeleton} style={look.meta}>
            {canOpen ? plural(topics.length, 'topic') : 'No topics yet'}
          </Words>
        </View>
        {canOpen && !skeleton && (
          <VectorIcon iconSet="Ionicons" iconName={open ? 'chevron-up' : 'chevron-down'} size={17} color={SITE.hint} />
        )}
      </TouchableOpacity>
      {open && canOpen && (
        <View style={s.topics}>
          <Words skeleton={skeleton} style={examStyles.text}>
            {topics.map(topic => quietCaps(topic.topic_name)).join('  ·  ')}
          </Words>
        </View>
      )}
    </View>
  );
};

const ExamSyllabusChaptersScreen = ({ navigation, route }: any) => {
  const exam: Exam = route.params.exam;
  const passed: ApiSyllabusGroup = route.params.group;
  const teacher = !!route.params?.teacher;

  const [group, setGroup] = useState<ApiSyllabusGroup | null>(null);
  // The skeleton shows on the first load, on a pull to refresh and on "Try
  // again"; coming back to the screen updates it in place.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Every chapter starts closed; the reader opens the ones they want.
  const [openIds, setOpenIds] = useState<number[]>([]);

  const load = useCallback(
    async (showSkeleton = false) => {
      if (showSkeleton) setLoading(true);
      setError(null);
      try {
        const list = await getExamSyllabusGroups(exam.id, passed.subject_id);
        const same = list.find(g => groupKey(g) === groupKey(passed));
        // Gone from the exam since: nothing left to list.
        setGroup(same ?? { ...passed, chapter_count: 0, chapters: [] });
      } catch (e: any) {
        console.log('[getExamSyllabusGroups] Error:', e?.response?.status, e?.message);
        setError(examErrorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [exam.id, passed],
  );

  const reload = useCallback(() => load(true), [load]);

  useFocusLoad(() => load());

  const toggle = (id: number) =>
    setOpenIds(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));

  // While loading: the chapters on screen, or those step two passed along.
  const shown: ApiSyllabusGroup | null = loading ? group ?? passed : group;

  const renderPage = (g: ApiSyllabusGroup, skeleton: boolean) => {
    const { chapters } = g;
    const size = [teacher ? syllabusClassLabel(g) : null, chapters.length ? groupSize(g) : 'No chapters']
      .filter(Boolean)
      .join(' · ');

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[look.scroll, chapters.length === 0 && look.scrollEmpty]}
        // The skeleton stands in for the spinner.
        refreshControl={<AppRefreshControl refreshing={false} onRefresh={reload} />}
      >
        {/* The subject, and how much of it the exam takes in */}
        <View style={[look.card, s.head]}>
          {skeleton ? (
            <Skeleton width={48} height={48} radius={10} />
          ) : (
            <SubjectIcon image={g.subject_image} size={48} />
          )}
          <View style={s.headText}>
            <Words skeleton={skeleton} style={examStyles.title}>
              {g.subject_name || 'Subject'}
            </Words>
            <Words skeleton={skeleton} style={look.meta}>
              {size}
            </Words>
          </View>
        </View>

        {chapters.length === 0 ? (
          <DocNoData
            icon="albums-outline"
            title="No chapters"
            subtitle="No chapters of this subject are set for this exam."
            skeleton={skeleton}
          />
        ) : (
          <ExamPart skeleton={skeleton}>
            {chapters.map((chapter, i) => (
              <ChapterLine
                key={chapter.id}
                number={i + 1}
                chapter={chapter}
                open={openIds.includes(chapter.id)}
                skeleton={skeleton}
                onToggle={() => toggle(chapter.id)}
              />
            ))}
          </ExamPart>
        )}
      </ScrollView>
    );
  };

  const renderBody = () => {
    if (loading && shown) return renderPage(shown, true);

    if (!group) {
      return <SubjectsError message={error ?? 'Something went wrong. Please try again.'} onRetry={reload} />;
    }

    return renderPage(group, false);
  };

  return (
    <SitePage>
      <AttendanceHeader title={exam.name} onBack={() => navigation.goBack()} />
      {renderBody()}
    </SitePage>
  );
};

export default ExamSyllabusChaptersScreen;

const s = StyleSheet.create({
  // The subject
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  headText: { flex: 1, gap: 2 },

  // The chapters
  chapter: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  chapterText: { flex: 1, gap: 1 },
  chapterName: { fontSize: 15, lineHeight: 21, fontWeight: '500', color: SITE.ink },
  // Under the chapter's name: past the number and its gap
  topics: { paddingLeft: 46, paddingBottom: 14 },
});
