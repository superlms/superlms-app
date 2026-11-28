import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import AppRefreshControl from '../../components/AppRefreshControl';
import type { PhotoEdit } from '../../components/PhotoEditor';
import PassportPhoto from '../../components/PassportPhoto';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { getTeacherProfile, updateTeacherPhoto, type PickedPhoto } from '../../api/teacherApi';
import { apiErr } from '../../utils/filePickers';
import { fromApiDate } from '../../utils/dayMonthYear';
import { DocHeader, DocError } from '../more/docUi';
import { SitePage } from '../more/siteLook';
import { DetailGroup, ProfileHead } from './profileLook';
import ProfileSkeleton from './ProfileSkeleton';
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
// brackets: "10th (Section A), Nursery (Section A, Section B)". A class set
// without a section brings all of its sections.
const classTeacherOf = (classes?: any[]) => {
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
  return [...sectionsOf]
    .map(([cls, sections]) => (sections.length ? `${cls} (${sections.join(', ')})` : cls))
    .join(', ');
};

type Row = [label: string, get: (d: TeacherProfile) => any];

// Every field the school can fill, by section. A field with nothing in it is
// left out (and a section with nothing at all), and appears once the school
// fills it in. The employee ID and the school are on the head card.
const SECTIONS: { title: string; rows: Row[] }[] = [
  {
    title: 'Account & contact',
    rows: [
      // What they sign in with — an email may be shared, this is theirs alone.
      ['Username', d => d.personal_info.username],
      ['Email', d => d.personal_info.email],
      ['Mobile', d => d.personal_info.mobile_number],
      ['Phone', d => unlessSame(d.personal_info.phone, d.personal_info.mobile_number)],
      ['Emergency contact', d => d.personal_info.emergency_contact],
    ],
  },
  {
    title: 'Personal',
    rows: [
      ['Date of birth', d => dayMonthYear(d.personal_info.dob)],
      ['Gender', d => capitalize(d.personal_info.gender)],
    ],
  },
  {
    title: 'Teaching',
    rows: [
      ['Date of joining', d => dayMonthYear(d.professional_info.date_of_joining)],
      ['Qualification', d => d.professional_info.qualification],
      ['Class teacher of', d => classTeacherOf(d.assignments?.classes)],
    ],
  },
  {
    title: 'Address',
    rows: [
      ['Address', d => d.address_info.address],
      ['City', d => d.address_info.city],
      ['State', d => d.address_info.state],
      ['Pincode', d => d.address_info.pincode],
    ],
  },
];

// The loading skeleton draws one row per field.
const SKELETON_LABELS = SECTIONS.flatMap(sec => sec.rows.map(([label]) => label));

// ─── Screen ───────────────────────────────────────────────────────────────────
const TeacherProfileScreen = () => {
  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [picked, setPicked]   = useState<PickedPhoto | null>(null);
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

  // Pick a photo, then set it in the passport-size frame (35 × 45 mm) before
  // it goes up; the server cuts it to the frame. The picker scales big photos
  // down first so the upload stays small.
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

  // Save in the frame: the frame stays open, saving, until the photo is in;
  // not saved, it stays to try again (or Cancel).
  const savePhoto = async (edit: PhotoEdit) => {
    const photo = picked;
    if (!photo || uploading) return;
    setUploading(true);
    try {
      setProfile(await updateTeacherPhoto(photo, edit.crop));
      setPicked(null);
    } catch (e: any) {
      console.log('[TeacherProfile] photo ❌', e?.response?.data ?? e?.message);
      AppAlert.alert('Could not update photo', apiErr(e, 'Please try again.'));
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <ProfileSkeleton labels={SKELETON_LABELS} subWidth="55%" />;
  if (error || !profile) {
    return <DocError title="Profile" message={error || 'Something went wrong.'} onRetry={fetchProfile} />;
  }

  const { personal_info: p, professional_info: pro, organization_info: org } = profile;

  // A clean, compact list in the website's colours (./profileLook): the head
  // card (photo — tap it to change it — name, "Teacher · Employee ID", the
  // school), then each section's slim rows.
  return (
    <SitePage>
      <DocHeader title="Profile" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
        refreshControl={
          <AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <ProfileHead
          image={p.image}
          initial={(p.name?.charAt(0) ?? 'T').toUpperCase()}
          name={val(p.name)}
          line={hasVal(pro.employee_id) ? `Teacher · Employee ID ${val(pro.employee_id)}` : 'Teacher'}
          sub={hasVal(org?.name) ? val(org.name) : null}
          onPhotoPress={choosePhoto}
          uploading={uploading}
        />

        {SECTIONS.map(sec => (
          <DetailGroup
            key={sec.title}
            title={sec.title}
            rows={sec.rows
              .map(([label, get]) => [label, get(profile)] as [string, any])
              .filter(([, v]) => hasVal(v))
              .map(([label, v]) => [label, val(v)] as [string, string])}
          />
        ))}
      </ScrollView>

      <PassportPhoto
        uri={picked?.uri ?? null}
        width={picked?.width}
        height={picked?.height}
        title="Profile photo"
        doneLabel="Save"
        busy={uploading}
        onCancel={() => setPicked(null)}
        onDone={savePhoto}
      />
    </SitePage>
  );
};

export default TeacherProfileScreen;

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40, gap: 20 },
});
