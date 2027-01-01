import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { useLastLoaded } from '../../hooks/useLastLoaded';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { CountCard } from '../exam/examLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { SubjectsError, subjectStyles as look } from '../subjects/SubjectsScreen';
import { SubjectIcon } from '../subjects/subjectIcon';
import { MarksBar } from '../teacherUpload/marksLook';
import {
  getStudentAssignments,
  getTeacherAssignments,
  assignmentErrorMessage,
  type Assignment,
} from '../../api/assignmentApi';
import { HIDDEN, STATUS, StandingPill, TO_SUBMIT, UPCOMING, Words, classLabel, dueLine } from './assignmentUi';

/**
 * Assignments, in the website's look as Homework and Exams are: how many there
 * are in one card, then a card per assignment — its subject's icon, its title,
 * what it is for and when it is due. Only those not past their due date are
 * listed, soonest due first. A student's card says where their answer stands; a
 * teacher's how many of the class have turned it in, and + in the header sets a
 * new one.
 */

// Before the list has ever loaded on this phone.
const sample = (id: number, title: string, subject: string, day: number): Assignment => ({
  id,
  title,
  description: null,
  type: 'written',
  submission_mode: 'both',
  file: null,
  standard_id: null,
  standard: 'Class 5',
  section_id: null,
  section: 'A',
  subject_id: null,
  subject,
  subject_image: null,
  created_by: null,
  start_date: null,
  end_date: `2026-09-${day} 17:00:00`,
  window_status: 'open',
  total_marks: 10,
  question_count: 0,
  class_size: 30,
  submitted_count: 12,
});

const SAMPLE: Assignment[] = [
  sample(-1, 'Chapter 3 worksheet', 'Mathematics', 24),
  sample(-2, 'Essay on the water cycle', 'Science', 25),
  sample(-3, 'Grammar practice', 'English', 27),
  sample(-4, 'Map work', 'Social Science', 30),
];

const studentStanding = (a: Assignment) =>
  a.submission ? STATUS[a.submission.status] : a.window_status === 'upcoming' ? UPCOMING : TO_SUBMIT;

// "2 to submit · 3 submitted" / "14 of 60 answers in"
const summaryLine = (list: Assignment[], teacher: boolean) => {
  if (teacher) {
    const sum = (of: (a: Assignment) => number | undefined) => list.reduce((n, a) => n + (of(a) ?? 0), 0);
    return `${sum(a => a.submitted_count)} of ${sum(a => a.class_size)} answers in`;
  }
  const sent = list.filter(a => a.submission).length;
  const open = list.filter(a => !a.submission && a.window_status !== 'upcoming').length;
  return [open > 0 && `${open} to submit`, sent > 0 && `${sent} submitted`].filter(Boolean).join(' · ') || null;
};

//  [icon]  Chapter 3 worksheet                  To submit
//          Mathematics
//  ◷ Due Tomorrow, 5:00 PM                              >
// A teacher's has the class in place of the subject's state, and how many of it
// have answered on a bar.
const AssignmentCard = ({
  a,
  teacher,
  onPress,
  skeleton,
}: {
  a: Assignment;
  teacher: boolean;
  onPress: () => void;
  skeleton: boolean;
}) => {
  const standing = teacher ? (a.is_active === false ? HIDDEN : null) : studentStanding(a);
  const sub = (teacher ? [a.subject, classLabel(a)] : [a.subject]).filter(Boolean).join(' · ');
  const sent = a.submitted_count ?? 0;
  const size = a.class_size ?? 0;

  return (
    <TouchableOpacity
      style={[look.card, s.card]}
      activeOpacity={0.75}
      onPress={onPress}
      disabled={skeleton}
      accessibilityRole="button"
      accessibilityLabel={[a.title, sub, dueLine(a), standing?.label].filter(Boolean).join(', ')}
    >
      <View style={s.head}>
        {skeleton ? <Skeleton width={42} height={42} radius={8} /> : <SubjectIcon image={a.subject_image} size={42} />}
        <View style={s.words}>
          <Words skeleton={skeleton} style={look.name} numberOfLines={2}>
            {a.title}
          </Words>
          {!!sub && (
            <Words skeleton={skeleton} style={look.meta} numberOfLines={1}>
              {sub}
            </Words>
          )}
        </View>
        {standing && <StandingPill standing={standing} skeleton={skeleton} />}
      </View>

      {teacher && (
        <View style={s.turnedIn}>
          <View style={look.fill}>
            {skeleton ? <Skeleton width="100%" height={6} radius={4} /> : <MarksBar part={sent} of={size} />}
          </View>
          <Words skeleton={skeleton} style={look.meta}>
            {`${sent}/${size} submitted`}
          </Words>
        </View>
      )}

      <View style={s.foot}>
        {skeleton ? (
          <Skeleton width={15} height={15} radius={8} />
        ) : (
          <VectorIcon iconSet="Ionicons" iconName="time-outline" size={15} color={SITE.teal700} />
        )}
        <View style={look.fill}>
          <Words skeleton={skeleton} style={s.due} numberOfLines={1}>
            {dueLine(a)}
          </Words>
        </View>
        {!skeleton && <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={16} color={SITE.hint} />}
      </View>
    </TouchableOpacity>
  );
};

const AssignmentList = ({ navigation, teacher }: { navigation: any; teacher: boolean }) => {
  const [items, setItems] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  // The list on screen came from the school.
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The list as it was, for the next first load to draw as a skeleton.
  const [last, remember] = useLastLoaded<Assignment[]>(teacher ? 'assignment-cards:teacher' : 'assignment-cards:student');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await (teacher ? getTeacherAssignments() : getStudentAssignments()));
      setLoaded(true);
    } catch (e: any) {
      console.log('[Assignments] Error:', e?.response?.status, e?.message);
      setError(assignmentErrorMessage(e));
      setLoaded(false);
    } finally {
      setLoading(false);
    }
  }, [teacher]);

  const { refreshing, onRefresh } = useRefresh(load);
  useFocusLoad(load);

  useEffect(() => {
    if (loaded) remember(items);
  }, [loaded, items, remember]);

  const open = (a: Assignment) => navigation.navigate('AssignmentDetail', { assignment: a, teacher });

  const renderList = (list: Assignment[], skeleton: boolean) => (
    <>
      <CountCard
        kicker="Assignments"
        count={list.length}
        title={list.length === 1 ? 'assignment' : 'assignments'}
        meta={summaryLine(list, teacher)}
        skeleton={skeleton}
      />
      {list.map(a => (
        <AssignmentCard key={a.id} a={a} teacher={teacher} onPress={() => open(a)} skeleton={skeleton} />
      ))}
    </>
  );

  const renderBody = () => {
    // The first load and a pull to refresh show the list as it was; coming
    // back to it refetches quietly.
    if (refreshing || (loading && items.length === 0)) {
      const kept = items.length > 0 ? items : last;
      return (
        <ScrollView contentContainerStyle={look.scroll} scrollEnabled={false} pointerEvents="none">
          {renderList(Array.isArray(kept) && kept.length > 0 ? kept : SAMPLE, true)}
        </ScrollView>
      );
    }

    if (error && items.length === 0) return <SubjectsError message={error} onRetry={load} />;

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[look.scroll, items.length === 0 && look.scrollEmpty]}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {items.length > 0 ? (
          renderList(items, false)
        ) : (
          <DocNoData
            icon="document-text-outline"
            title="No assignments"
            subtitle={
              teacher
                ? 'Tap + to set an assignment for one of your classes.'
                : 'Assignments for your class will appear here until they are due.'
            }
          />
        )}
      </ScrollView>
    );
  };

  return (
    <SitePage>
      <AttendanceHeader
        title="Assignments"
        onBack={() => navigation.goBack()}
        right={
          teacher
            ? { icon: 'add', size: 20, label: 'New assignment', onPress: () => navigation.navigate('AssignmentForm') }
            : undefined
        }
      />
      {renderBody()}
    </SitePage>
  );
};

export const StudentAssignmentsScreen = ({ navigation }: any) => <AssignmentList navigation={navigation} teacher={false} />;

export const TeacherAssignmentsScreen = ({ navigation }: any) => <AssignmentList navigation={navigation} teacher />;

const s = StyleSheet.create({
  card: { padding: 14, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  words: { flex: 1, gap: 2 },
  turnedIn: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  due: { fontSize: 12.5, lineHeight: 17, fontWeight: '500', color: SITE.text },
});
