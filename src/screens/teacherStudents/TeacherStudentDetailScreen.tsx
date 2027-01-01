import React, { useCallback, useRef, useState } from 'react';
import { ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { AppAlert, AppDialog } from '../../components/AppDialog';
import { useRefresh } from '../../hooks/useRefresh';
import { useLastLoaded } from '../../hooks/useLastLoaded';
import { apiErr } from '../../utils/filePickers';
import { fromApiDate } from '../../utils/dayMonthYear';
import { quietCaps } from '../../utils/quietCaps';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SitePage } from '../more/siteLook';
import { FieldCard, type Field } from '../profile/teacherProfileLook';
import { SubjectsError } from '../subjects/SubjectsScreen';
import { StudentDetail, StudentRow, deleteStudent, getStudent } from '../../api/teacherStudentApi';
import StudentPhotoModal from './StudentPhotoModal';
import { StudentHead, look } from './studentsLook';

/**
 * One of a class teacher's students, laid out as the teacher's own Profile is:
 * the photo, the name and the class in one card, then a card per section of
 * what the school keeps about them. A field with nothing in it is left out,
 * and so is a section with none filled.
 *
 * Edit in the header opens the student's form, and the bin beside it removes
 * them, once asked; saved, it comes back here showing what was saved. The photo,
 * tapped, opens large, to be cropped there (StudentPhotoModal).
 *
 * Route params: id, classes (passed on to the form).
 */

// Normalise a field for display: empty, "null" or "N/A" counts as nothing.
const val = (v: any): string => {
  if (v === null || v === undefined) return '';
  const str = String(v).trim();
  return str === '' || ['n/a', 'null'].includes(str.toLowerCase()) ? '' : str;
};

// "2015-04-12" → "12/04/2015"; anything else as it came.
const dayMonthYear = (v?: string | null) => fromApiDate(v) || val(v);

const capitalize = (v?: string | null) => (val(v) ? val(v).charAt(0).toUpperCase() + val(v).slice(1) : '');

// "Class 6 · Section A", for under the name.
const classLine = (d: StudentDetail) => [quietCaps(val(d.class)), quietCaps(val(d.section))].filter(Boolean).join(' · ');

// Every field, in page order: who they are and their family, then their numbers
// at school, then where they live. Their class stands under the name, and the
// dot on the photo says whether they are active. Short ones that follow each
// other share a line.
const sectionsOf = (d: StudentDetail): { title: string; fields: Field[] }[] =>
  [
    {
      title: 'Personal',
      fields: [
        { label: 'Email', icon: 'mail-outline', value: val(d.email) },
        { label: 'Mobile', icon: 'call-outline', value: val(d.phone) },
        { label: 'DOB', icon: 'calendar-outline', value: dayMonthYear(d.dob), half: true },
        { label: 'Gender', icon: 'male-female-outline', value: capitalize(d.gender), half: true },
        { label: 'Religion', icon: 'flower-outline', value: val(d.religion), half: true },
        { label: 'Aadhaar No', icon: 'id-card-outline', value: val(d.aadhar_no), half: true },
        { label: 'Father’s Name', icon: 'person-outline', value: val(d.father_name) },
        { label: 'Mother’s Name', icon: 'person-outline', value: val(d.mother_name) },
      ],
    },
    {
      title: 'School',
      fields: [
        { label: 'Admission No', icon: 'card-outline', value: val(d.admission_no), half: true },
        { label: 'Roll No', icon: 'list-outline', value: val(d.roll_no), half: true },
        { label: 'Registration No', icon: 'document-text-outline', value: val(d.registration_number), half: true },
        { label: 'PEN Number', icon: 'barcode-outline', value: val(d.pen_no), half: true },
        { label: 'Date of Admission', icon: 'calendar-outline', value: dayMonthYear(d.date_of_admission), half: true },
        { label: 'Apaar ID', icon: 'finger-print-outline', value: val(d.appar_id), half: true },
      ],
    },
    {
      title: 'Address',
      fields: [
        { label: 'Address', icon: 'home-outline', value: val(d.local_address) || val(d.permanent_address) },
        { label: 'City', icon: 'location-outline', value: val(d.city), half: true },
        { label: 'State', icon: 'map-outline', value: val(d.state), half: true },
        { label: 'Pincode', icon: 'navigate-outline', value: val(d.pincode) },
      ],
    },
  ].map(sec => ({ ...sec, fields: sec.fields.filter(f => f.value !== '') }));

// A student never opened on this phone: an ordinary one, with what the list
// already said about them (name, class, numbers) in its place.
const sampleOf = (row?: Partial<StudentDetail> | null): StudentDetail => ({
  id: 0,
  user_id: 0,
  full_name: 'Aarav Sharma',
  email: 'aarav.sharma@example.com',
  phone: '9876543210',
  gender: 'male',
  admission_no: '26SSIC160315',
  roll_no: '12',
  class: 'Class 6',
  section: 'Section A',
  dob: '2014-04-12',
  father_name: 'Rajesh Sharma',
  mother_name: 'Sunita Sharma',
  date_of_admission: '2024-04-01',
  local_address: 'House 12, Gandhi Nagar',
  city: 'Lucknow',
  state: 'Uttar Pradesh',
  pincode: '226001',
  is_active: true,
  transportation_required: false,
  ...(row ?? {}),
});

// What is kept of a student for the skeleton: the page's words, not the photo.
const toKeep = (d: StudentDetail): StudentDetail => ({ ...d, image: d.image ? 'kept' : null, photo_circle: null });

const TeacherStudentDetailScreen = ({ navigation, route }: any) => {
  const id: number = route?.params?.id;
  const classes = route?.params?.classes;
  // The row of the list it was opened from, for a skeleton of this student.
  const row: StudentRow | undefined = route?.params?.row;
  const [d, setD] = useState<StudentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The photo shown large.
  const [viewing, setViewing] = useState(false);
  const [last, rememberLast] = useLastLoaded<StudentDetail>(id ? `teacher-student:${id}` : null);
  // The newest load wins: an older one that answers late is ignored.
  const seq = useRef(0);

  const load = useCallback(
    async (tellFailure = false) => {
      const mine = ++seq.current;
      try {
        const got = await getStudent(id);
        if (mine !== seq.current) return;
        setD(got);
        setError(null);
        rememberLast(toKeep(got));
      } catch (e) {
        if (mine !== seq.current) return;
        const message = apiErr(e, 'Could not load this student.');
        // The page already shown stays; only a first load shows the error.
        setError(message);
        if (tellFailure) AppAlert.alert('Could not refresh', message);
      }
    },
    [id, rememberLast],
  );

  // Back from Edit, the page shows what was saved.
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const pull = useCallback(() => load(true), [load]);
  const { refreshing, onRefresh } = useRefresh(pull);

  // Remove, asked first; then back to the list, which has one fewer.
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const remove = async () => {
    if (removing) return;
    setRemoving(true);
    try {
      await deleteStudent(id);
      setConfirming(false);
      navigation.navigate('TeacherStudents');
    } catch (e) {
      AppAlert.alert('Could not remove', apiErr(e, 'Please try again.'));
    } finally {
      setRemoving(false);
    }
  };

  const edit = () => navigation.navigate('TeacherStudentForm', { id, classes, row: d ?? row });

  const header = (
    <AttendanceHeader
      title="Student"
      onBack={() => navigation.goBack()}
      right={d ? { icon: 'create-outline', label: 'Edit student', onPress: edit, size: 19 } : undefined}
      also={d ? { icon: 'trash-outline', label: 'Remove student', onPress: () => setConfirming(true), size: 18 } : undefined}
    />
  );

  if (error && !d) {
    return (
      <SitePage>
        {header}
        <SubjectsError
          message={error}
          onRetry={() => {
            setError(null);
            load();
          }}
        />
      </SitePage>
    );
  }

  if (!d) {
    // The page drawn as a skeleton from this student: what was shown the last
    // time they were opened here, else what the list said about them.
    const kept = last ?? sampleOf(row);
    return (
      <SitePage>
        {header}
        <ScrollView scrollEnabled={false} contentContainerStyle={look.scroll} showsVerticalScrollIndicator={false}>
          <StudentHead name={val(kept.full_name) || 'Student'} line={classLine(kept)} active={kept.is_active} skeleton />
          {sectionsOf(kept).map(sec => (
            <FieldCard key={sec.title} title={sec.title} fields={sec.fields} skeleton />
          ))}
        </ScrollView>
      </SitePage>
    );
  }

  const circle = d.photo_circle && d.photo_circle.w > 0 && d.photo_circle.h > 0 ? d.photo_circle : null;

  return (
    <SitePage>
      {header}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={look.scroll}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* The photo, tapped, opens large */}
        <StudentHead
          name={val(d.full_name) || 'Student'}
          line={classLine(d)}
          image={d.image}
          circle={circle}
          active={d.is_active}
          onPhotoPress={() => setViewing(true)}
        />
        {sectionsOf(d).map(sec => (
          <FieldCard key={sec.title} title={sec.title} fields={sec.fields} />
        ))}
      </ScrollView>

      <StudentPhotoModal
        student={viewing ? d : null}
        onClose={() => setViewing(false)}
        onSaved={(_, image) => setD(prev => (prev ? { ...prev, image, photo_circle: null } : prev))}
        onCircleSaved={(_, photo_circle) => setD(prev => (prev ? { ...prev, photo_circle } : prev))}
      />

      <AppDialog
        visible={confirming}
        title="Remove this student?"
        message={`${val(d.full_name) || 'This student'} and their login will be deleted. This cannot be undone.`}
        actions={[
          { text: 'Cancel', style: 'cancel', onPress: () => setConfirming(false) },
          { text: 'Remove', style: 'destructive', onPress: remove, loading: removing },
        ]}
        onRequestClose={() => setConfirming(false)}
      />
    </SitePage>
  );
};

export default TeacherStudentDetailScreen;
