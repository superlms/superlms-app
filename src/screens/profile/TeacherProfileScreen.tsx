import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { theme, onThemeChange } from '../../utils/theme';
import AppRefreshControl from '../../components/AppRefreshControl';
import VectorIcon from '../../components/VectorIcon';
import type { PhotoEdit } from '../../components/PhotoEditor';
import PassportPhoto from '../../components/PassportPhoto';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { getTeacherProfile, updateTeacherPhoto, type PickedPhoto } from '../../api/teacherApi';
import { apiErr } from '../../utils/filePickers';
import { fromApiDate } from '../../utils/dayMonthYear';
import { DocHeader, DocError } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { FONT_HEADING } from '../../utils/appFont';
import ProfileSkeleton from './ProfileSkeleton';
import { AppAlert } from '../../components/AppDialog';
import { UploadStatus } from '../../components/TransferToast';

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

// Every field the school can fill, in page order: professional ID first, then
// personal, then address, and the classes they are class teacher of last. The
// username — what they sign in with — comes first of all. Name and email sit at
// the top, so they aren't repeated. A field with nothing in it
// is left out, and appears once the school fills it in. The loading skeleton
// draws one row per entry.
const ROWS: [string, (d: TeacherProfile) => any][] = [
  // What they sign in with — an email may be shared, this is theirs alone.
  ['Username', d => d.personal_info.username],
  ['Employee ID', d => d.professional_info.employee_id],
  ['Mobile', d => d.personal_info.mobile_number],
  ['Phone', d => unlessSame(d.personal_info.phone, d.personal_info.mobile_number)],
  ['Emergency Contact', d => d.personal_info.emergency_contact],
  ['DOB', d => dayMonthYear(d.personal_info.dob)],
  ['Gender', d => capitalize(d.personal_info.gender)],
  ['Date of Joining', d => dayMonthYear(d.professional_info.date_of_joining)],
  ['Qualification', d => d.professional_info.qualification],
  ['Address', d => d.address_info.address],
  ['City', d => d.address_info.city],
  ['State', d => d.address_info.state],
  ['Pincode', d => d.address_info.pincode],
  ['Class Teacher', d => classTeacherOf(d.assignments?.classes)],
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

  if (loading) return <ProfileSkeleton labels={ROWS.map(([label]) => label)} subWidth="55%" />;
  if (error || !profile) {
    return <DocError title="Profile" message={error || 'Something went wrong.'} onRetry={fetchProfile} />;
  }

  const { personal_info: p } = profile;

  // One plain list (see ROWS); empty fields are left out.
  const rows = ROWS
    .map(([label, get]) => [label, get(profile)] as [string, any])
    .filter(([, v]) => hasVal(v));

  // The website's look (more/siteLook): the soft glow, the photo in a teal
  // ring with a teal camera mark, the name in the display face and the details
  // in one rounded card.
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
        {/* Photo (tap to add or change), name, email — centred */}
        <View style={s.head}>
          <TouchableOpacity activeOpacity={0.8} onPress={choosePhoto} disabled={uploading}>
            {p.image ? (
              <Image source={{ uri: p.image }} style={s.avatar} />
            ) : (
              <View style={[s.avatar, s.avatarFallback]}>
                <Text style={s.avatarInitial}>
                  {(p.name?.charAt(0) ?? 'T').toUpperCase()}
                </Text>
              </View>
            )}
            {uploading ? (
              <UploadStatus compact color={theme.colors.white} style={[s.avatar, s.avatarBusy]} />
            ) : (
              <View style={s.avatarBadge}>
                <VectorIcon iconSet="Ionicons" iconName="camera" size={15} color={theme.colors.white} />
              </View>
            )}
          </TouchableOpacity>
          <Text style={s.name}>{val(p.name)}</Text>
          {hasVal(p.email) && (
            <Text style={s.email}>{val(p.email)}</Text>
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
  avatarBusy: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Small camera mark on the photo's lower right, so it reads as tappable.
  avatarBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: SITE.teal,
    borderWidth: 2,
    borderColor: SITE.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  email: { fontSize: 13, color: SITE.muted, marginTop: 4, textAlign: 'center' },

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
