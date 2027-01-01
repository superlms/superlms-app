import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { getStudentProfile } from '../../api/studentApi';
import { DocHeader, DocError } from '../more/docUi';
import { SitePage } from '../more/siteLook';
import { DetailGroup, ProfileHead } from './profileLook';
import ProfileSkeleton from './ProfileSkeleton';
import { fromApiDate } from '../../utils/dayMonthYear';

// ─── Types ────────────────────────────────────────────────────────────────────
interface ProfileData {
  personal_info:    Record<string, any>;
  family_info:      Record<string, any>;
  address_info:     Record<string, any>;
  academic_info:    Record<string, any>;
  transport_info:   Record<string, any>;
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

// The server's "2024-07-03" as the school writes a date: "03/07/2024"; a
// date in any other shape is shown as it came.
const dayMonthYear = (v: any) => fromApiDate(v) || v;

// A second number only when it differs from the first.
const unlessSame = (v: any, other: any) => (val(v) === val(other) ? null : v);

type Row = [label: string, get: (d: ProfileData) => any];

// Every field the school can fill, by section. A field with nothing in it is
// left out (and a section with nothing at all), and appears once the school
// fills it in. The class, section and roll no. are on the head card.
const SECTIONS: { title: string; rows: Row[] }[] = [
  {
    title: 'Personal',
    rows: [
      ['Email', d => d.personal_info.email],
      ['Mobile', d => d.personal_info.mobile_number],
      ['Phone', d => unlessSame(d.personal_info.phone, d.personal_info.mobile_number)],
      ['Date of birth', d => dayMonthYear(d.personal_info.dob)],
      ['Gender', d => d.personal_info.gender],
      ['Religion', d => d.personal_info.religion],
      ['Aadhar No', d => d.personal_info.aadhar_no],
      ['APAAR ID', d => d.personal_info.appar_id],
      ['Registration No', d => d.personal_info.registration_number],
    ],
  },
  {
    title: 'Family',
    rows: [
      ['Father', d => d.family_info.father_name],
      ['Mother', d => d.family_info.mother_name],
    ],
  },
  {
    title: 'Academic',
    rows: [
      ['Admission No', d => d.academic_info.admission_no],
      ['Class teacher', d => d.academic_info.class_teacher],
      ['Date of admission', d => dayMonthYear(d.academic_info.date_of_admission)],
      ['Board', d => d.academic_info.board],
    ],
  },
  {
    title: 'Address',
    rows: [
      // The one address: the permanent one only where no other was saved.
      ['Address', d => (hasVal(d.address_info.local_address) ? d.address_info.local_address : d.address_info.permanent_address)],
      ['City', d => d.address_info.city],
      ['State', d => d.address_info.state],
      ['Pincode', d => d.address_info.pincode],
    ],
  },
  {
    title: 'Transport',
    rows: [['Route', d => d.transport_info?.active_transport?.route_name]],
  },
];

// The loading skeleton draws one row per field.
const SKELETON_LABELS = SECTIONS.flatMap(sec => sec.rows.map(([label]) => label));

// ─── Screen ───────────────────────────────────────────────────────────────────
// A clean, compact list in the website's colours (./profileLook): the head
// card (photo, name, class · roll no., school), then each section's slim rows.
const StudentProfileScreen = () => {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  const fetchProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getStudentProfile();
      setProfile(data);
    } catch (e: any) {
      console.log('[StudentProfile] ❌', e?.response?.data ?? e?.message);
      setError(e?.response?.data?.message ?? 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  };

  const { refreshing, onRefresh } = useRefresh(fetchProfile);

  useFocusLoad(fetchProfile);

  if (loading) return <ProfileSkeleton labels={SKELETON_LABELS} subWidth="42%" />;
  if (error || !profile) {
    return <DocError title="Profile" message={error || 'Something went wrong.'} onRetry={fetchProfile} />;
  }

  const { personal_info: p, academic_info: ac, organization_info: org } = profile;

  // "Class 2 A · Roll 12" — each part only when the school has set it; "Class"
  // goes only before a number ("Nursery A", "Class 10th B").
  const cls = val(ac.standard_name);
  const classLine = [
    hasVal(ac.standard_name)
      ? `${/^\d/.test(cls) ? 'Class ' : ''}${cls}${hasVal(ac.section_name) ? ` ${val(ac.section_name)}` : ''}`
      : null,
    hasVal(ac.roll_no) ? `Roll ${val(ac.roll_no)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <SitePage>
      <DocHeader title="Profile" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <ProfileHead
          image={p.image}
          initial={(p.full_name?.charAt(0) ?? 'S').toUpperCase()}
          name={val(p.full_name)}
          line={classLine || null}
          sub={hasVal(org?.name) ? val(org.name) : null}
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
    </SitePage>
  );
};

export default StudentProfileScreen;

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40, gap: 20 },
});
