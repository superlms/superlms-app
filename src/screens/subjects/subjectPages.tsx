import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { BarSpace } from '../../components/FloatingBar';
import { useLastLoaded } from '../../hooks/useLastLoaded';
import type { TeacherCombo } from '../../api/contentApi';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { CountCard, ExamPart, examStyles } from '../exam/examLook';
import { Words } from '../exam/examUi';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { comboClass } from './outlineUi';
import { SubjectIcon } from './subjectIcon';
import { chapterSize, useStudentSubjects, useTeacherSubjects, type SubjectWithChapters } from './subjectLists';
import { SubjectsError, subjectStyles as look } from './SubjectsScreen';

/**
 * The first page of Syllabus and Study Content in the website's look, as Exam
 * Syllabus's subjects are: how many subjects there are in one card, then the
 * subjects as rows of another, each opening onto its chapters.
 *
 * A first load and a pull to refresh draw the page as a skeleton from its own
 * rows — those on screen, those it held last time on this phone, or ordinary
 * ones before that.
 */

/** What a row says, kept so the list can draw itself as a skeleton next time. */
export interface KeptSubject {
  key: string;
  title: string;
  /** The class it is taught to, on a teacher's pages. */
  cls?: string | null;
  meta?: string | null;
}

/** Where a page keeps its rows on this phone, and what it draws before its first load. */
export interface KeepList {
  name: string;
  sample: KeptSubject[];
}

// Ordinary subjects, for a phone that has not opened the page yet.
export const SAMPLE_STUDENT_SUBJECTS: KeptSubject[] = [
  { key: 's1', title: 'Mathematics', meta: '6 chapters · 18 topics' },
  { key: 's2', title: 'Science', meta: '5 chapters · 15 topics' },
  { key: 's3', title: 'English', meta: '4 chapters · 12 topics' },
  { key: 's4', title: 'Hindi', meta: 'No chapters yet' },
  { key: 's5', title: 'Social Science', meta: '5 chapters · 14 topics' },
];

export const SAMPLE_TEACHER_SUBJECTS: KeptSubject[] = [
  { key: 't1', title: 'Mathematics', cls: '10 A' },
  { key: 't2', title: 'Mathematics', cls: '9 B' },
  { key: 't3', title: 'Science', cls: '8 A' },
  { key: 't4', title: 'Science', cls: '8 B' },
];

interface Item extends KeptSubject {
  image?: string | null;
  onPress?: () => void;
}

//  (icon)  Mathematics                                   ›
//          10th A
//          4 chapters · 12 topics
const SubjectLine = ({ item, first, skeleton }: { item: Item; first: boolean; skeleton: boolean }) => (
  <TouchableOpacity
    style={[examStyles.row, !first && examStyles.rowLine]}
    activeOpacity={0.75}
    onPress={item.onPress}
    disabled={skeleton}
    accessibilityRole="button"
  >
    {skeleton ? <Skeleton width={42} height={42} radius={9} /> : <SubjectIcon image={item.image} size={42} />}
    <View style={s.body}>
      <Words skeleton={skeleton} style={look.name} numberOfLines={2}>
        {item.title}
      </Words>
      {!!item.cls && (
        <Words skeleton={skeleton} style={examStyles.strong} numberOfLines={1}>
          {item.cls}
        </Words>
      )}
      {!!item.meta && (
        <Words skeleton={skeleton} style={look.meta} numberOfLines={1}>
          {item.meta}
        </Words>
      )}
    </View>
    {!skeleton && <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={16} color={SITE.hint} />}
  </TouchableOpacity>
);

const SubjectsPage = ({
  navigation,
  title,
  kicker,
  countMeta,
  items,
  keep,
  empty,
  state,
}: {
  navigation: any;
  title: string;
  /** Over the count. */
  kicker: string;
  /** Under "subjects" in the count. */
  countMeta: string | null;
  items: Item[];
  keep: KeepList;
  empty: { title: string; subtitle: string };
  state: {
    loading: boolean;
    loaded: boolean;
    error: string | null;
    load: () => void;
    refreshing: boolean;
    onRefresh: () => void;
  };
}) => {
  const { loading, loaded, error, load, refreshing, onRefresh } = state;
  const [last, remember] = useLastLoaded<KeptSubject[]>(keep.name);

  const keptKey = loaded ? JSON.stringify(items.map(({ key, title: t, cls, meta }) => ({ key, title: t, cls, meta }))) : null;
  useEffect(() => {
    if (keptKey) remember(JSON.parse(keptKey));
  }, [keptKey, remember]);

  const content = () => {
    if (error && items.length === 0 && !loading && !refreshing) {
      return <SubjectsError message={error} onRetry={load} />;
    }

    // Coming back to the list refetches quietly, without blanking it.
    const skeleton = refreshing || (loading && items.length === 0);
    const list: Item[] =
      skeleton && items.length === 0 ? (Array.isArray(last) && last.length > 0 ? last : keep.sample) : items;

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[look.scroll, list.length === 0 && look.scrollEmpty]}
        // The skeleton stands in for the spinner.
        refreshControl={<AppRefreshControl refreshing={false} onRefresh={onRefresh} />}
      >
        {list.length === 0 ? (
          <DocNoData icon="albums-outline" title={empty.title} subtitle={empty.subtitle} />
        ) : (
          <>
            <CountCard
              kicker={kicker}
              count={list.length}
              title={list.length === 1 ? 'subject' : 'subjects'}
              meta={countMeta}
              skeleton={skeleton}
            />
            <ExamPart skeleton={skeleton}>
              {list.map((item, i) => (
                <SubjectLine key={item.key} item={item} first={i === 0} skeleton={skeleton} />
              ))}
            </ExamPart>
          </>
        )}
        <BarSpace />
      </ScrollView>
    );
  };

  return (
    <SitePage>
      <AttendanceHeader title={title} onBack={() => navigation.goBack()} />
      {content()}
    </SitePage>
  );
};

// ── A student's subjects ─────────────────────────────────────────────────────
export const StudentSubjectList = ({
  navigation,
  title,
  metaFor = sub => chapterSize(sub.chapters),
  totalFor = subs => chapterSize(subs.flatMap(sub => sub.chapters)),
  onOpen,
  keep,
}: {
  navigation: any;
  title: string;
  metaFor?: (subject: SubjectWithChapters) => string | null;
  /** The same, of all the subjects together: under the count. */
  totalFor?: (subjects: SubjectWithChapters[]) => string | null;
  onOpen: (subject: SubjectWithChapters) => void;
  keep: KeepList;
}) => {
  const { subjects, ...state } = useStudentSubjects();

  return (
    <SubjectsPage
      navigation={navigation}
      title={title}
      kicker={title}
      countMeta={totalFor(subjects)}
      items={subjects.map(sub => ({
        key: String(sub.id),
        image: sub.image,
        // The name as the school typed it in the admin panel.
        title: sub.name,
        meta: metaFor(sub),
        onPress: () => onOpen(sub),
      }))}
      keep={keep}
      empty={{ title: 'No subjects yet', subtitle: 'No subjects have been assigned to your class.' }}
      state={state}
    />
  );
};

// ── A teacher's class-and-subject pairs ──────────────────────────────────────
export const TeacherSubjectList = ({
  navigation,
  title,
  onOpen,
  keep,
}: {
  navigation: any;
  title: string;
  onOpen: (combo: TeacherCombo) => void;
  keep: KeepList;
}) => {
  const { combos, ...state } = useTeacherSubjects();
  const classes = new Set(combos.map(c => `${c.standardId}-${c.sectionId}`)).size;

  return (
    <SubjectsPage
      navigation={navigation}
      title={title}
      kicker={title}
      countMeta={classes === 1 ? 'in 1 class' : `in ${classes} classes`}
      items={combos.map(c => ({
        key: c.key,
        image: c.subjectImage,
        title: c.subjectName,
        cls: comboClass(c) || null,
        onPress: () => onOpen(c),
      }))}
      keep={keep}
      empty={{ title: 'No subjects assigned', subtitle: 'You don’t teach any class and subject yet.' }}
      state={state}
    />
  );
};

const s = StyleSheet.create({
  body: { flex: 1, gap: 2 },
});
