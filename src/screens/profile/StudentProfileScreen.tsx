import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { getStudentProfile } from '../../api/studentApi';
import { DocHeader, DocError } from '../more/docUi';
import { HeroChip, SITE, SiteCard, SiteField, SiteHero, SitePage, SiteStats } from '../more/siteLook';
import { FONT_HEADING } from '../../utils/appFont';
import ProfileSkeleton from './ProfileSkeleton';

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

// A second number only when it differs from the first.
const unlessSame = (v: any, other: any) => (val(v) === val(other) ? null : v);

type Row = [string, (d: ProfileData) => any];

// Every field the school can fill, by section. A field with nothing in it is
// left out (and a section with nothing at all), and appears once the school
// fills it in. Class, section and roll no. are the tiles under the hero; the
// name and admission no. are on the hero itself.
const SECTIONS: { title: string; icon: string; rows: Row[] }[] = [
  {
    title: 'Personal details',
    icon: 'person-outline',
    rows: [
      ['Email', d => d.personal_info.email],
      ['Mobile', d => d.personal_info.mobile_number],
      ['Phone', d => unlessSame(d.personal_info.phone, d.personal_info.mobile_number)],
      ['Date of birth', d => d.personal_info.dob],
      ['Gender', d => d.personal_info.gender],
      ['Religion', d => d.personal_info.religion],
      ['Aadhar No', d => d.personal_info.aadhar_no],
      ['APAAR ID', d => d.personal_info.appar_id],
      ['Registration No', d => d.personal_info.registration_number],
    ],
  },
  {
    title: 'Family',
    icon: 'people-outline',
    rows: [
      ['Father', d => d.family_info.father_name],
      ['Mother', d => d.family_info.mother_name],
    ],
  },
  {
    title: 'Academic',
    icon: 'school-outline',
    rows: [
      ['Class teacher', d => d.academic_info.class_teacher],
      ['Date of admission', d => d.academic_info.date_of_admission],
      ['Board', d => d.academic_info.board],
    ],
  },
  {
    title: 'Address',
    icon: 'location-outline',
    rows: [
      ['Local address', d => d.address_info.local_address],
      ['Permanent address', d => d.address_info.permanent_address],
      ['City', d => d.address_info.city],
      ['State', d => d.address_info.state],
      ['Pincode', d => d.address_info.pincode],
    ],
  },
  {
    title: 'Transport',
    icon: 'bus-outline',
    rows: [['Route', d => d.transport_info?.active_transport?.route_name]],
  },
];

// The loading skeleton draws one row per field.
const SKELETON_LABELS = SECTIONS.flatMap(sec => sec.rows.map(([label]) => label));

// ─── Screen ───────────────────────────────────────────────────────────────────
// In the website's look (more/siteLook), built bold: a teal hero with the
// photo in a white ring, the name, the school and the admission no.; three
// tiles (class, section, roll no.); then each section in its own card.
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

  const stats = [
    { icon: 'school-outline', label: 'Class', value: ac.standard_name },
    { icon: 'grid-outline', label: 'Section', value: ac.section_name },
    { icon: 'ribbon-outline', label: 'Roll No', value: ac.roll_no },
  ]
    .filter(t => hasVal(t.value))
    .map(t => ({ ...t, value: val(t.value) }));

  const sections = SECTIONS.map(sec => ({
    ...sec,
    rows: sec.rows.map(([label, get]) => [label, get(profile)] as [string, any]).filter(([, v]) => hasVal(v)),
  })).filter(sec => sec.rows.length > 0);

  return (
    <SitePage>
      <DocHeader title="Profile" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <SiteHero style={s.hero}>
          <View style={s.ring}>
            {p.image ? (
              <Image source={{ uri: p.image }} style={s.avatar} />
            ) : (
              <View style={[s.avatar, s.avatarFallback]}>
                <Text style={s.avatarInitial}>{(p.full_name?.charAt(0) ?? 'S').toUpperCase()}</Text>
              </View>
            )}
          </View>
          <Text style={s.name}>{val(p.full_name)}</Text>
          {hasVal(org?.name) && (
            <Text style={s.line} numberOfLines={2}>
              {val(org.name)}
            </Text>
          )}
          {hasVal(ac.admission_no) && (
            <View style={s.chips}>
              <HeroChip icon="id-card-outline" text={`Admission No. ${val(ac.admission_no)}`} />
            </View>
          )}
        </SiteHero>

        <SiteStats items={stats} />

        {sections.map(sec => (
          <SiteCard key={sec.title} icon={sec.icon} title={sec.title}>
            {sec.rows.map(([label, value], i) => (
              <SiteField key={label} label={label} value={val(value)} last={i === sec.rows.length - 1} />
            ))}
          </SiteCard>
        ))}
      </ScrollView>
    </SitePage>
  );
};

export default StudentProfileScreen;

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40, gap: 14 },

  hero: { alignItems: 'center', paddingTop: 26, paddingBottom: 22 },
  // The photo in a white ring on the teal.
  ring: {
    padding: 4,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  avatar: { width: 96, height: 96, borderRadius: 48, resizeMode: 'cover', borderWidth: 3, borderColor: SITE.white },
  avatarFallback: { backgroundColor: SITE.teal50, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontFamily: FONT_HEADING, fontSize: 38, fontWeight: '800', color: SITE.teal700 },
  name: {
    marginTop: 14,
    fontFamily: FONT_HEADING,
    fontSize: 23,
    lineHeight: 29,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: SITE.white,
    textAlign: 'center',
  },
  line: { marginTop: 4, fontSize: 13.5, lineHeight: 19, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  chips: { marginTop: 14, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
});
