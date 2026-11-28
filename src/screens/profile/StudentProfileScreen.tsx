import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { onThemeChange } from '../../utils/theme';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { getStudentProfile } from '../../api/studentApi';
import { DocHeader, DocError } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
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

// Every field the school can fill, in page order: personal, family, academic,
// address, the transport route (for a student on a route), and the class
// teacher last. Name and admission no. sit at the top, so they aren't repeated.
// A field with nothing in it is left out, and appears once the school fills it
// in. The loading skeleton draws one row per entry.
const ROWS: [string, (d: ProfileData) => any][] = [
  ['Email', d => d.personal_info.email],
  ['Mobile', d => d.personal_info.mobile_number],
  ['Phone', d => unlessSame(d.personal_info.phone, d.personal_info.mobile_number)],
  ['DOB', d => d.personal_info.dob],
  ['Gender', d => d.personal_info.gender],
  ['Religion', d => d.personal_info.religion],
  ['Aadhar No', d => d.personal_info.aadhar_no],
  ['APAAR ID', d => d.personal_info.appar_id],
  ['Registration No', d => d.personal_info.registration_number],
  ['Father Name', d => d.family_info.father_name],
  ['Mother Name', d => d.family_info.mother_name],
  ['Class', d => d.academic_info.standard_name],
  ['Section', d => d.academic_info.section_name],
  ['Roll No', d => d.academic_info.roll_no],
  ['Date of Admission', d => d.academic_info.date_of_admission],
  ['Board', d => d.academic_info.board],
  ['Local Address', d => d.address_info.local_address],
  ['Permanent Address', d => d.address_info.permanent_address],
  ['City', d => d.address_info.city],
  ['State', d => d.address_info.state],
  ['Pincode', d => d.address_info.pincode],
  ['Transport Route', d => d.transport_info?.active_transport?.route_name],
  ['Class Teacher', d => d.academic_info.class_teacher],
];

// ─── Info Row: label, then value from the middle ──────────────────────────────
const InfoRow = ({
  label, value, last,
}: {
  label: string; value: any; last?: boolean;
}) => (
  <View style={[s.infoRow, !last && s.infoRowBorder]}>
    <Text style={s.infoLabel}>{label}</Text>
    <Text style={s.infoValue}>{val(value)}</Text>
  </View>
);

// ─── Screen ───────────────────────────────────────────────────────────────────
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

  if (loading) return <ProfileSkeleton labels={ROWS.map(([label]) => label)} subWidth="42%" />;
  if (error || !profile) {
    return <DocError title="Profile" message={error || 'Something went wrong.'} onRetry={fetchProfile} />;
  }

  const { personal_info: p, academic_info: ac } = profile;

  // One plain list (see ROWS); empty fields are left out.
  const rows = ROWS
    .map(([label, get]) => [label, get(profile)] as [string, any])
    .filter(([, v]) => hasVal(v));

  // The website's look (more/siteLook): the soft glow, the photo in a teal
  // ring, the name in the display face, the admission no. on a teal pill and
  // the details in one rounded card.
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
        {/* Photo, name, admission no. — centred */}
        <View style={s.head}>
          {p.image ? (
            <Image source={{ uri: p.image }} style={s.avatar} />
          ) : (
            <View style={[s.avatar, s.avatarFallback]}>
              <Text style={s.avatarInitial}>
                {(p.full_name?.charAt(0) ?? 'S').toUpperCase()}
              </Text>
            </View>
          )}
          <Text style={s.name}>{val(p.full_name)}</Text>
          {hasVal(ac.admission_no) && (
            <View style={s.pill}>
              <Text style={s.pillText}>Admission No. {val(ac.admission_no)}</Text>
            </View>
          )}
        </View>

        <View style={s.body}>
          {rows.map(([label, value], i) => (
            <InfoRow
              key={label}
              label={label}
              value={value}
              last={i === rows.length - 1}
            />
          ))}
        </View>
      </ScrollView>
    </SitePage>
  );
};

export default StudentProfileScreen;

const __mk_s = () => StyleSheet.create({
  scroll: { paddingBottom: 40 },

  // Head
  head: { alignItems: 'center', paddingTop: 28, paddingBottom: 24, paddingHorizontal: 20 },
  // The photo in a soft teal ring.
  avatar: {
    width: 104,
    height: 104,
    borderRadius: 52,
    resizeMode: 'cover',
    borderWidth: 4,
    borderColor: SITE.teal100,
  },
  avatarFallback: {
    backgroundColor: SITE.teal50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { fontFamily: FONT_HEADING, fontSize: 38, fontWeight: '800', color: SITE.teal700 },
  // The website's display heading.
  name: {
    fontFamily: FONT_HEADING,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: SITE.ink,
    textAlign: 'center',
    marginTop: 14,
  },
  pill: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: SITE.teal50,
  },
  pillText: { fontSize: 12, fontWeight: '600', color: SITE.teal700 },

  // The details in one soft rounded card, as the website's cards are.
  body: {
    marginHorizontal: 20,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 12px 26px -20px rgba(12,38,32,0.30)',
  },

  // Two left-aligned columns: label in the left half, value from the middle.
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 14 },
  infoRowBorder: { borderBottomWidth: 1, borderBottomColor: SITE.edge },
  infoLabel: { width: '50%', paddingRight: 12, fontSize: 14, color: SITE.muted },
  infoValue: { flex: 1, fontSize: 14, fontWeight: '500', color: SITE.ink },
});


// Themed stylesheets — rebuilt on light/dark toggle.
let s = __mk_s();
onThemeChange(() => { s = __mk_s(); });
