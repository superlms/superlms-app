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
import AppRefreshControl from '../../components/AppRefreshControl';
import VectorIcon from '../../components/VectorIcon';
import type { PhotoEdit } from '../../components/PhotoEditor';
import PassportPhoto from '../../components/PassportPhoto';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { getTeacherProfile, updateTeacherPhoto, type PickedPhoto } from '../../api/teacherApi';
import { apiErr } from '../../utils/filePickers';
import { fromApiDate } from '../../utils/dayMonthYear';
import { DocHeader, DocError } from '../more/docUi';
import { HeroChip, SITE, SiteCard, SiteField, SiteHero, SitePage, SiteStats } from '../more/siteLook';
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

type Row = [string, (d: TeacherProfile) => any];

// Every field the school can fill, by section. A field with nothing in it is
// left out (and a section with nothing at all), and appears once the school
// fills it in. The name, email and employee ID are on the hero; how many
// subjects and classes they have and when they joined are the tiles under it.
const SECTIONS: { title: string; icon: string; rows: Row[] }[] = [
  {
    title: 'Account & contact',
    icon: 'call-outline',
    rows: [
      // What they sign in with — an email may be shared, this is theirs alone.
      ['Username', d => d.personal_info.username],
      ['Mobile', d => d.personal_info.mobile_number],
      ['Phone', d => unlessSame(d.personal_info.phone, d.personal_info.mobile_number)],
      ['Emergency contact', d => d.personal_info.emergency_contact],
    ],
  },
  {
    title: 'Personal details',
    icon: 'person-outline',
    rows: [
      ['Date of birth', d => dayMonthYear(d.personal_info.dob)],
      ['Gender', d => capitalize(d.personal_info.gender)],
    ],
  },
  {
    title: 'Teaching',
    icon: 'school-outline',
    rows: [
      ['Qualification', d => d.professional_info.qualification],
      ['Class teacher of', d => classTeacherOf(d.assignments?.classes)],
    ],
  },
  {
    title: 'Address',
    icon: 'location-outline',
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

  const { personal_info: p, professional_info: pro, assignments: asg } = profile;

  const count = (n?: number) => (n ? String(n) : null);
  const stats = [
    { icon: 'book-outline', label: 'Subjects', value: count(asg?.subjects?.length) },
    { icon: 'people-outline', label: 'Classes', value: count(asg?.classes?.length) },
    { icon: 'calendar-outline', label: 'Joined', value: dayMonthYear(pro.date_of_joining) },
  ]
    .filter(t => hasVal(t.value))
    .map(t => ({ ...t, value: val(t.value) }));

  const sections = SECTIONS.map(sec => ({
    ...sec,
    rows: sec.rows.map(([label, get]) => [label, get(profile)] as [string, any]).filter(([, v]) => hasVal(v)),
  })).filter(sec => sec.rows.length > 0);

  // In the website's look (more/siteLook), built bold: a teal hero with the
  // photo in a white ring (tap to change it — the white camera mark), the
  // name, the email and the employee ID; tiles for subjects, classes and the
  // joining date; then each section in its own card.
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
        <SiteHero style={s.hero}>
          <TouchableOpacity activeOpacity={0.85} onPress={choosePhoto} disabled={uploading}>
            <View style={s.ring}>
              {p.image ? (
                <Image source={{ uri: p.image }} style={s.avatar} />
              ) : (
                <View style={[s.avatar, s.avatarFallback]}>
                  <Text style={s.avatarInitial}>{(p.name?.charAt(0) ?? 'T').toUpperCase()}</Text>
                </View>
              )}
              {uploading && <UploadStatus compact color={SITE.white} style={[s.avatar, s.avatarBusy]} />}
            </View>
            {!uploading && (
              <View style={s.avatarBadge}>
                <VectorIcon iconSet="Ionicons" iconName="camera" size={15} color={SITE.teal700} />
              </View>
            )}
          </TouchableOpacity>
          <Text style={s.name}>{val(p.name)}</Text>
          {hasVal(p.email) && (
            <Text style={s.line} numberOfLines={1}>
              {val(p.email)}
            </Text>
          )}
          {hasVal(pro.employee_id) && (
            <View style={s.chips}>
              <HeroChip icon="id-card-outline" text={`Employee ID ${val(pro.employee_id)}`} />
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
  avatarBusy: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // A white camera mark on the photo's lower right, so it reads as tappable.
  avatarBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: SITE.white,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 10px -4px rgba(12,38,32,0.45)',
  },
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
