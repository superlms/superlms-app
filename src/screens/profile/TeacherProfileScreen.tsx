import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import AppRefreshControl from '../../components/AppRefreshControl';
import PhotoCropper, { type CropRect } from '../../components/PhotoCropper';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { getTeacherProfile, updateTeacherPhoto, type PickedPhoto } from '../../api/teacherApi';
import { apiErr } from '../../utils/filePickers';
import { fromApiDate } from '../../utils/dayMonthYear';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SitePage } from '../more/siteLook';
import { SubjectsError } from '../subjects/SubjectsScreen';
import PhotoView from './PhotoView';
import { FieldCard, TeacherHead, TeacherProfileSkeleton, type Field } from './teacherProfileLook';
import { AppAlert } from '../../components/AppDialog';

// ─── Types ────────────────────────────────────────────────────────────────────
interface TeacherProfile {
  personal_info:     Record<string, any>;
  professional_info: Record<string, any>;
  address_info:      Record<string, any>;
  assignments:       { subjects: any[]; classes: any[]; sections: any[]; summary: Record<string, any> };
  organization_info: Record<string, any>;
}

// Normalize any field to a display string — missing/empty/"N/A" → dash.
const val = (v: any): string => {
  if (v === null || v === undefined) return '—';
  const str = String(v).trim();
  if (str === '' || str.toLowerCase() === 'n/a' || str.toLowerCase() === 'null') {
    return '—';
  }
  return str;
};

const hasVal = (v: any) => val(v) !== '—';

// Gender is stored lower-case ("male").
const capitalize = (v: any) => (hasVal(v) ? val(v).charAt(0).toUpperCase() + val(v).slice(1) : v);

// The server's "1990-08-15" as the school writes a date: "15/08/1990". A date
// in any other shape is shown as it came.
const dayMonthYear = (v: any) => fromApiDate(v) || v;

// A second number only when it differs from the first.
const unlessSame = (v: any, other: any) => (val(v) === val(other) ? null : v);

// The classes the teacher is class teacher of, each with its sections in
// brackets: "10th (Section A)", "Nursery (Section A, Section B)". A class set
// without a section brings all of its sections.
const classTeacherOf = (classes?: any[]): string[] => {
  const sectionsOf = new Map<string, string[]>();
  (classes ?? []).forEach(c => {
    if (!hasVal(c.standard_name)) return;
    const names: string[] = hasVal(c.section_name)
      ? [val(c.section_name)]
      : (c.section_names ?? []).filter(hasVal).map(val);
    const list = sectionsOf.get(val(c.standard_name)) ?? [];
    names.forEach(n => !list.includes(n) && list.push(n));
    sectionsOf.set(val(c.standard_name), list);
  });
  return [...sectionsOf].map(([cls, sections]) => (sections.length ? `${cls} (${sections.join(', ')})` : cls));
};

interface Row {
  label: string;
  icon: string;
  get: (d: TeacherProfile) => any;
  half?: boolean;
}

// Every field the school can fill, by section. A field with nothing in it is
// left out (and a section with nothing at all), and appears once the school
// fills it in. The photo, the name and the username are on the head card.
const SECTIONS: { title: string; rows: Row[] }[] = [
  {
    title: 'Personal',
    rows: [
      { label: 'Name', icon: 'person-outline', get: d => d.personal_info.name },
      { label: 'Mobile', icon: 'call-outline', get: d => d.personal_info.mobile_number, half: true },
      {
        label: 'Phone',
        icon: 'call-outline',
        get: d => unlessSame(d.personal_info.phone, d.personal_info.mobile_number),
        half: true,
      },
      { label: 'Email', icon: 'mail-outline', get: d => d.personal_info.email },
      { label: 'Date of birth', icon: 'calendar-outline', get: d => dayMonthYear(d.personal_info.dob), half: true },
      { label: 'Gender', icon: 'male-female-outline', get: d => capitalize(d.personal_info.gender), half: true },
      { label: 'Qualification', icon: 'school-outline', get: d => d.professional_info.qualification },
      {
        label: 'Date of joining',
        icon: 'briefcase-outline',
        get: d => dayMonthYear(d.professional_info.date_of_joining),
      },
      { label: 'Class teacher of', icon: 'people-outline', get: d => classTeacherOf(d.assignments?.classes).join(', ') },
      { label: 'Employee ID', icon: 'card-outline', get: d => d.professional_info.employee_id },
    ],
  },
  {
    title: 'Address',
    rows: [
      { label: 'Address', icon: 'home-outline', get: d => d.address_info.address },
      { label: 'City', icon: 'location-outline', get: d => d.address_info.city, half: true },
      { label: 'State', icon: 'map-outline', get: d => d.address_info.state, half: true },
      { label: 'Pincode', icon: 'navigate-outline', get: d => d.address_info.pincode },
    ],
  },
  {
    title: 'Other details',
    rows: [
      { label: 'School', icon: 'business-outline', get: d => d.organization_info?.name },
      { label: 'Emergency contact', icon: 'alert-circle-outline', get: d => d.personal_info.emergency_contact },
    ],
  },
];

// The loading page: each section with as many lines as it can fill.
const SKELETON = SECTIONS.map(({ title, rows }) => ({
  title,
  lines: rows.length - Math.floor(rows.filter(r => r.half).length / 2),
}));

const fieldsOf = (rows: Row[], d: TeacherProfile): Field[] =>
  rows
    .map(({ label, icon, get, half }) => ({ label, icon, half, value: val(get(d)) }))
    .filter(f => hasVal(f.value));

// ─── Screen ───────────────────────────────────────────────────────────────────
const TeacherProfileScreen = ({ navigation }: any) => {
  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [picked, setPicked]   = useState<PickedPhoto | null>(null);
  const [enlarged, setEnlarged] = useState(false);
  const [uploading, setUploading] = useState(false);

  const fetchProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getTeacherProfile();
      setProfile(data);
    } catch (e: any) {
      console.log('[TeacherProfile] ❌', e?.response?.data ?? e?.message);
      setError(e?.response?.data?.message ?? 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  };

  const { refreshing, onRefresh } = useRefresh(fetchProfile);

  useFocusLoad(fetchProfile);

  // Pick a photo, then set it in the circle before it goes up; the server
  // cuts it to the square round the circle. The picker scales big photos down
  // first so the upload stays small.
  const choosePhoto = () => {
    launchImageLibrary({ mediaType: 'photo', quality: 0.9, maxWidth: 1600, maxHeight: 1600 }, res => {
      if (res.didCancel) return;
      if (res.errorCode) {
        AppAlert.alert('Could not open photos', res.errorMessage ?? 'Please try again.');
        return;
      }
      const a = res.assets?.[0];
      if (!a?.uri) return;
      setPicked({
        uri: a.uri,
        type: a.type ?? 'image/jpeg',
        name: a.fileName ?? 'photo.jpg',
        width: a.width,
        height: a.height,
      });
    });
  };

  // Done in the circle: it stays open, saving, until the photo is in;
  // not saved, it stays to try again (or Cancel).
  const savePhoto = async (crop: CropRect) => {
    const photo = picked;
    if (!photo || uploading) return;
    setUploading(true);
    try {
      setProfile(await updateTeacherPhoto(photo, crop));
      setPicked(null);
    } catch (e: any) {
      console.log('[TeacherProfile] photo ❌', e?.response?.data ?? e?.message);
      AppAlert.alert('Could not update photo', apiErr(e, 'Please try again.'));
    } finally {
      setUploading(false);
    }
  };

  const content = () => {
    // The first load and a pull to refresh show the skeleton; coming back to
    // the page refetches quietly, without blanking it.
    if (refreshing || (loading && !profile)) return <TeacherProfileSkeleton sections={SKELETON} />;
    if (!profile) return <SubjectsError message={error || 'Something went wrong.'} onRetry={fetchProfile} />;

    const p = profile.personal_info;
    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <TeacherHead
          image={p.image}
          initial={(p.name?.charAt(0) || 'T').toUpperCase()}
          name={val(p.name)}
          username={hasVal(p.username) ? val(p.username) : null}
          onPhotoPress={() => (p.image ? setEnlarged(true) : choosePhoto())}
          onCameraPress={choosePhoto}
          uploading={uploading}
        />
        {SECTIONS.map(sec => (
          <FieldCard key={sec.title} title={sec.title} fields={fieldsOf(sec.rows, profile)} />
        ))}
      </ScrollView>
    );
  };

  return (
    <SitePage>
      <AttendanceHeader title="Profile" onBack={() => navigation.goBack()} />
      {content()}

      <PhotoView
        uri={enlarged ? profile?.personal_info.image ?? null : null}
        name={val(profile?.personal_info.name)}
        onClose={() => setEnlarged(false)}
      />
      <PhotoCropper
        uri={picked?.uri ?? null}
        width={picked?.width}
        height={picked?.height}
        busy={uploading}
        onCancel={() => setPicked(null)}
        onDone={savePhoto}
      />
    </SitePage>
  );
};

export default TeacherProfileScreen;

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 40, gap: 14 },
});
