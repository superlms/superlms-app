import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton, SkeletonIcon } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useFocusLoad } from '../../hooks/useRefresh';
import { useLastLoaded } from '../../hooks/useLastLoaded';
import { DocError, DocNoData } from '../more/docUi';
import { MorePage, moreStyles } from '../more/moreLook';
import { SITE } from '../more/siteLook';
import { SubjectIcon } from '../subjects/subjectIcon';
import { plural } from '../subjects/subjectsUi';
import { getCopyClasses, marksErrorMessage, type CopyClass } from '../../api/marksApi';
import type { Exam } from '../exam/examData';
import { Words } from '../exam/examUi';
import { marksClassLabel } from './MarksClassesScreen';

/**
 * Upload Copy, step two: the classes and sections the teacher teaches (one
 * row per subject taught there, a line between them, no card), each saying how many copies are up. A row
 * opens the class's students (CopySheet).
 *
 * As in the admin panel, a copy can only go up against saved marks, so a class
 * whose marks aren't in says so.
 *
 * A load — the first, a pull to refresh, Try again — draws the page as a
 * skeleton from the classes it shows, or those it held last time.
 */

const classKey = (c: CopyClass) => `${c.standard_id}-${c.section_id}-${c.subject_id}`;

// "No copies uploaded" · "4 of 30 copies uploaded" · "All copies uploaded"
export const copyStatus = (c: CopyClass) => {
  if (!c.has_marks) return 'Marks not added yet';
  if (c.uploaded === 0) return 'No copies uploaded';
  if (c.uploaded < c.marked) return `${c.uploaded} of ${c.marked} copies uploaded`;
  return 'All copies uploaded';
};

const sampleClass = (
  id: number,
  standard: string,
  section: string,
  subject: string,
  students: number,
  marked: number,
  uploaded: number,
): CopyClass => ({
  standard_id: id,
  standard_name: standard,
  section_id: id,
  section_name: section,
  subject_id: id,
  subject_name: subject,
  subject_image: null,
  students,
  marked,
  uploaded,
  has_marks: marked > 0,
});

// Ordinary classes, for a list never loaded on this phone.
const SAMPLE_CLASSES: CopyClass[] = [
  sampleClass(1, 'Class 6', 'A', 'Mathematics', 32, 32, 12),
  sampleClass(2, 'Class 7', 'A', 'Mathematics', 30, 30, 0),
  sampleClass(3, 'Class 8', 'B', 'Science', 28, 0, 0),
];

//   (icon)  Class 5 - A                                  >
//           Hindi · 32 students
//           4 of 32 copies uploaded
const ClassRow = ({
  item,
  isLast,
  onPress,
  skeleton,
}: {
  item: CopyClass;
  isLast: boolean;
  onPress: () => void;
  skeleton?: boolean;
}) => (
  <TouchableOpacity
    style={[s.row, !isLast && s.rowDivider]}
    activeOpacity={0.7}
    onPress={onPress}
    disabled={skeleton}
    accessibilityRole="button"
  >
    {skeleton ? (
      <Skeleton width={42} height={42} radius={9} />
    ) : (
      <SubjectIcon image={item.subject_image} size={42} />
    )}
    <View style={s.body}>
      <Words skeleton={skeleton} style={s.name} numberOfLines={1}>
        {marksClassLabel(item)}
      </Words>
      <Words skeleton={skeleton} style={s.meta} numberOfLines={1}>
        {item.subject_name} · {plural(item.students, 'student')}
      </Words>
      <Words
        skeleton={skeleton}
        style={[s.status, item.uploaded > 0 && s.statusUploaded]}
        numberOfLines={1}
      >
        {copyStatus(item)}
      </Words>
    </View>
    {skeleton ? (
      <SkeletonIcon iconName="chevron-forward" size={16} />
    ) : (
      <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={16} color={SITE.hint} />
    )}
  </TouchableOpacity>
);

const CopyClassesScreen = ({ navigation, route }: any) => {
  const exam: Exam = route.params.exam;
  const [classes, setClasses] = useState<CopyClass[]>([]);
  // The skeleton shows on the first load, on a pull to refresh and on "Try
  // again"; coming back from a class updates the list in place.
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The classes are the teacher's whatever the exam: this exam's last list,
  // else the last one of any exam.
  const [lastHere, rememberHere] = useLastLoaded<CopyClass[]>(`copy-classes:${exam.id}`);
  const [lastAny, rememberAny] = useLastLoaded<CopyClass[]>('copy-classes');
  const last = Array.isArray(lastHere) ? lastHere : lastAny;

  const load = useCallback(
    async (showSkeleton = false) => {
      if (showSkeleton) setLoading(true);
      setError(null);
      try {
        const list = await getCopyClasses(exam.id);
        setClasses(list);
        setLoaded(true);
        rememberHere(list);
        rememberAny(list);
      } catch (e: any) {
        console.log('[getCopyClasses] Error:', e?.response?.status, e?.message);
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
        <Words skeleton={skeleton} style={s.count}>
          Choose a class · {shown.length} {shown.length === 1 ? 'class' : 'classes'}
        </Words>
        {shown.map((item, i) => (
          <ClassRow
            key={classKey(item)}
            item={item}
            isLast={i === shown.length - 1}
            skeleton={skeleton}
            onPress={() => navigation.navigate('CopySheet', { exam, cls: item })}
          />
        ))}
      </>
    );

  return (
    <MorePage title={exam.name} onBack={() => navigation.goBack()}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={moreStyles.page}
        // The skeleton stands in for the spinner.
        refreshControl={<AppRefreshControl refreshing={false} onRefresh={reload} />}
      >
        {loading ? (
          page(true)
        ) : error && !loaded ? (
          <DocError message={error} onRetry={reload} />
        ) : (
          page(false)
        )}
      </ScrollView>
    </MorePage>
  );
};

export default CopyClassesScreen;

const s = StyleSheet.create({
  count: { marginTop: 14, marginBottom: 2, fontSize: 12.5, lineHeight: 18, color: SITE.muted },

  // Row — the subject's icon tile, then the class, subject and copies status
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: SITE.edge },
  body: { flex: 1, gap: 2 },
  name: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: SITE.ink },
  meta: { fontSize: 13, lineHeight: 19, color: SITE.muted },
  status: { fontSize: 12, lineHeight: 17, color: SITE.muted },
  statusUploaded: { color: SITE.teal700, fontWeight: '600' },
});
