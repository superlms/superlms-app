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
import { SubjectsError, subjectStyles as look, useCardWidth } from '../subjects/SubjectsScreen';
import { plural } from '../subjects/subjectsUi';
import { getMarksClasses, marksErrorMessage, type MarksClass } from '../../api/marksApi';
import type { Exam } from '../exam/examData';
import { Words } from '../exam/examUi';
import { MarksBar } from './marksLook';

/**
 * Marks, step two: the classes and sections the teacher teaches, in the
 * website's look as Subjects is — how many of them have the exam's marks in one
 * card, then a card per class and subject with how far its own marks have come.
 * A card opens the class's students (MarksSheet).
 *
 * A load — the first, a pull to refresh, Try again — draws the page as a
 * skeleton from the classes it shows, or those it held last time.
 */

// "Class 5 - A", for a marks class or a copies one.
export const marksClassLabel = (c: { standard_name: string; section_name: string }) =>
  [c.standard_name, c.section_name].filter(Boolean).join(' - ');

const classKey = (c: MarksClass) => `${c.standard_id}-${c.section_id}-${c.subject_id}`;

const sampleClass = (id: number, standard: string, section: string, subject: string, students: number): MarksClass => ({
  standard_id: id,
  standard_name: standard,
  section_id: id,
  section_name: section,
  subject_id: id,
  subject_name: subject,
  subject_image: null,
  students,
  saved: 0,
  absent: 0,
});

// Ordinary classes, for a list never loaded on this phone.
const SAMPLE_CLASSES: MarksClass[] = [
  sampleClass(1, 'Class 6', 'A', 'Mathematics', 32),
  sampleClass(2, 'Class 7', 'A', 'Mathematics', 30),
  sampleClass(3, 'Class 8', 'B', 'Science', 28),
];

const isDone = (c: MarksClass) => c.saved > 0 && c.saved >= c.students;

// Icon, and a tick once every student has marks; the subject and the class; then
// how many students have marks.
const ClassCard = ({
  item,
  width,
  onPress,
  skeleton,
}: {
  item: MarksClass;
  width: number;
  onPress: () => void;
  skeleton?: boolean;
}) => {
  const added = item.saved > 0;
  const status = !added
    ? 'Marks not added'
    : !isDone(item)
    ? `Added for ${item.saved} of ${item.students}`
    : ['Marks added', item.absent > 0 ? `${item.absent} absent` : null].filter(Boolean).join(' · ');

  return (
    <TouchableOpacity
      style={[look.card, look.subject, { width }]}
      activeOpacity={0.75}
      onPress={onPress}
      disabled={skeleton}
      accessibilityRole="button"
      accessibilityLabel={`${item.subject_name}, ${marksClassLabel(item)}, ${status}`}
    >
      <View style={look.top}>
        {skeleton ? <Skeleton width={42} height={42} radius={9} /> : <SubjectIcon image={item.subject_image} size={42} />}
        {!skeleton && (
          <VectorIcon
            iconSet="Ionicons"
            iconName={isDone(item) ? 'checkmark-circle' : 'chevron-forward'}
            size={isDone(item) ? 22 : 16}
            color={isDone(item) ? SITE.teal : SITE.hint}
          />
        )}
      </View>
      <View style={look.words}>
        <Words skeleton={skeleton} style={look.name} numberOfLines={2}>
          {item.subject_name}
        </Words>
        <Words skeleton={skeleton} style={s.cls} numberOfLines={1}>
          {marksClassLabel(item)}
        </Words>
        <Words skeleton={skeleton} style={look.meta} numberOfLines={1}>
          {plural(item.students, 'student')}
        </Words>
      </View>
      {/* At the bottom, so those of a row line up. */}
      <View style={look.barBox}>
        <View style={s.foot}>
          {skeleton ? <Skeleton width="100%" height={6} radius={4} /> : <MarksBar part={item.saved} of={item.students} />}
          <Words skeleton={skeleton} style={[s.status, added && s.statusAdded]} numberOfLines={1}>
            {status}
          </Words>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const MarksClassesScreen = ({ navigation, route }: any) => {
  const exam: Exam = route.params.exam;
  const cardWidth = useCardWidth();
  const [classes, setClasses] = useState<MarksClass[]>([]);
  // The skeleton shows on the first load, on a pull to refresh and on "Try
  // again"; coming back from a saved class updates the list in place.
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The classes are the teacher's whatever the exam: this exam's last list,
  // else the last one of any exam.
  const [lastHere, rememberHere] = useLastLoaded<MarksClass[]>(`marks-classes:${exam.id}`);
  const [lastAny, rememberAny] = useLastLoaded<MarksClass[]>('marks-classes');
  const last = Array.isArray(lastHere) ? lastHere : lastAny;

  const load = useCallback(
    async (showSkeleton = false) => {
      if (showSkeleton) setLoading(true);
      setError(null);
      try {
        const list = await getMarksClasses(exam.id);
        setClasses(list);
        setLoaded(true);
        rememberHere(list);
        rememberAny(list);
      } catch (e: any) {
        console.log('[getMarksClasses] Error:', e?.response?.status, e?.message);
        setError(marksErrorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [exam.id, rememberHere, rememberAny],
  );

  const reload = useCallback(() => load(true), [load]);

  useFocusLoad(() => load());

  // While it loads, the page is drawn from the classes it shows.
  const shown = !loading ? classes : loaded ? classes : Array.isArray(last) ? last : SAMPLE_CLASSES;
  const done = shown.filter(isDone).length;

  const page = (skeleton: boolean) =>
    shown.length === 0 ? (
      <DocNoData
        icon="people-outline"
        title="No classes assigned"
        subtitle="Classes and subjects from your timetable will appear here."
        skeleton={skeleton}
      />
    ) : (
      <>
        <View style={[look.card, look.summary]}>
          <Words skeleton={skeleton} style={look.kicker}>
            MARKS ADDED
          </Words>
          <View style={look.pctRow}>
            <Words skeleton={skeleton} style={look.total}>
              {done}
            </Words>
            <View style={look.fill}>
              <Words skeleton={skeleton} style={look.summaryTitle}>
                of {shown.length === 1 ? '1 class' : `${shown.length} classes`}
              </Words>
              <Words skeleton={skeleton} style={look.meta}>
                {done === shown.length ? 'Every class is complete' : 'Choose a class to add its marks'}
              </Words>
            </View>
          </View>
          {skeleton ? (
            <Skeleton width="100%" height={8} radius={4} />
          ) : (
            <MarksBar part={done} of={shown.length} thick />
          )}
        </View>
        <View style={look.grid}>
          {shown.map(item => (
            <ClassCard
              key={classKey(item)}
              item={item}
              width={cardWidth}
              skeleton={skeleton}
              onPress={() => navigation.navigate('MarksSheet', { exam, cls: item })}
            />
          ))}
        </View>
      </>
    );

  return (
    <SitePage>
      <AttendanceHeader title={exam.name} onBack={() => navigation.goBack()} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          look.scroll,
          (shown.length === 0 || (!loading && error && !loaded)) && look.scrollEmpty,
        ]}
        // The skeleton stands in for the spinner.
        refreshControl={<AppRefreshControl refreshing={false} onRefresh={reload} />}
      >
        {loading ? page(true) : error && !loaded ? <SubjectsError message={error} onRetry={reload} /> : page(false)}
      </ScrollView>
    </SitePage>
  );
};

export default MarksClassesScreen;

const s = StyleSheet.create({
  cls: { fontSize: 13.5, lineHeight: 18, fontWeight: '500', color: SITE.text },
  foot: { gap: 7 },
  status: { fontSize: 12, lineHeight: 16, color: SITE.muted },
  statusAdded: { fontWeight: '600', color: SITE.teal700 },
});
