import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import CroppedPhoto from '../../components/CroppedPhoto';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { FONT_HEADING } from '../../utils/appFont';
import type { StudentRow } from '../../api/teacherStudentApi';
import { Words } from '../homework/homeworkUi';
import { CARD_EDGE, SITE } from '../more/siteLook';

/**
 * A class teacher's Students in the website's look, as their Profile and
 * Subjects are: how many there are in one card, the class in another, a
 * student's page and form in a white card per section.
 */

// ── How many, of which class, and which of them the list shows ───────────────
export type StudentsFilter = 'all' | 'active' | 'inactive';

// Each one's ink and tint, as Mark Attendance's figures have.
const FILTERS: { key: StudentsFilter; label: string; ink: string; fill: string }[] = [
  { key: 'all', label: 'All', ink: SITE.ink, fill: '#f4f7f6' },
  { key: 'active', label: 'Active', ink: SITE.teal700, fill: SITE.teal100 },
  { key: 'inactive', label: 'Inactive', ink: '#d02c4c', fill: '#fdeef1' },
];

//   NURSERY (A)
//   7 students
//   ▬▬▬▬▬▬▬▬▬▬▬▬▬▬──
//   [7 All ^] [6 Active v] [1 Inactive v]
// The card Mark Attendance has: a figure tapped lists its students below, and
// tapped again goes back to all.
export const StudentsSummary = ({
  active,
  inactive,
  of,
  filter,
  onFilter,
  skeleton,
}: {
  active: number;
  inactive: number;
  of: string;
  filter: StudentsFilter;
  onFilter: (f: StudentsFilter) => void;
  skeleton?: boolean;
}) => {
  const count = { all: active + inactive, active, inactive };
  return (
    <View style={[look.card, s.summary]}>
      {!!of && <Words skeleton={skeleton} style={s.kicker}>{of.toUpperCase()}</Words>}
      <View style={s.totalRow}>
        <Words skeleton={skeleton} style={s.total}>{count[filter]}</Words>
        <Words skeleton={skeleton} style={s.totalText}>{count[filter] === 1 ? 'student' : 'students'}</Words>
      </View>
      {/* The active ones' share of the class */}
      <View style={s.bar}>
        {!skeleton && active > 0 && <View style={{ flex: active, backgroundColor: SITE.teal }} />}
        {!skeleton && inactive > 0 && <View style={{ flex: inactive, backgroundColor: '#f0506e' }} />}
      </View>
      <View style={s.tiles}>
        {FILTERS.map(f => {
          const open = filter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              activeOpacity={0.7}
              disabled={skeleton}
              onPress={() => onFilter(open ? 'all' : f.key)}
              accessibilityRole="button"
              accessibilityLabel={`${f.label}: ${count[f.key]}`}
              accessibilityState={{ expanded: open }}
              style={[s.tile, { backgroundColor: skeleton ? '#f4f7f6' : f.fill }, open && !skeleton && { borderColor: f.key === 'all' ? SITE.teal : f.ink }]}
            >
              <Words skeleton={skeleton} style={[s.tileValue, { color: f.ink }]}>{count[f.key]}</Words>
              <Words skeleton={skeleton} style={s.tileLabel}>{f.label}</Words>
              <View style={skeleton && s.unseen}>
                <VectorIcon iconSet="Ionicons" iconName={open ? 'chevron-up' : 'chevron-down'} size={13} color={f.ink} />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

/** In the list's place when the filter leaves no one. */
export const NoStudentsCard = ({ filter }: { filter: StudentsFilter }) => (
  <View style={[look.card, s.none]}>
    <View style={s.noneIcon}>
      <VectorIcon iconSet="Ionicons" iconName="people-outline" size={26} color={SITE.teal} />
    </View>
    <Text style={s.noneTitle}>{filter === 'inactive' ? 'No inactive students' : 'No active students'}</Text>
    <Text style={s.noneText}>
      {filter === 'inactive' ? 'Every student here is active.' : 'Every student here is inactive.'}
    </Text>
  </View>
);

// ── A student's page: who they are ───────────────────────────────────────────
export const StudentHead = ({
  name,
  line,
  image,
  circle,
  active,
  onPhotoPress,
  skeleton,
}: {
  name: string;
  /** Under the name: their class. */
  line?: string;
  image?: string | null;
  /** The circle set on the photo with Profile, if one is. */
  circle?: StudentRow['photo_circle'];
  /** The dot on the photo: green for an active student, red for an inactive one. */
  active: boolean;
  onPhotoPress?: () => void;
  skeleton?: boolean;
}) => (
  <View style={[look.card, s.head]}>
    {skeleton ? (
      <Skeleton width={PHOTO + 6} height={PHOTO + 6} radius={PHOTO / 2 + 3} />
    ) : (
      <TouchableOpacity
        style={look.photoRing}
        activeOpacity={0.85}
        onPress={onPhotoPress}
        disabled={!image}
        accessibilityRole={image ? 'button' : undefined}
        accessibilityLabel={image ? 'View photo' : undefined}
      >
        {image && circle ? (
          <CroppedPhoto uri={image} crop={circle} size={PHOTO} style={look.photo} />
        ) : image ? (
          <Image source={{ uri: image }} style={look.photo} />
        ) : (
          <View style={[look.photo, look.photoEmpty]}>
            <Text style={s.photoInitial}>{name.charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <View
          style={[s.state, { backgroundColor: active ? ACTIVE : INACTIVE }]}
          accessible
          accessibilityLabel={active ? 'Active' : 'Inactive'}
        />
      </TouchableOpacity>
    )}
    <View style={s.headWords}>
      <Words skeleton={skeleton} style={s.name}>{name}</Words>
      {!!line && <Words skeleton={skeleton} style={s.line}>{line}</Words>}
    </View>
  </View>
);

// ── A block of the form, in its own card ─────────────────────────────────────
export const FormCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View style={[look.card, s.form]}>
    <Text style={s.formTitle}>{title}</Text>
    {children}
  </View>
);

const ACTIVE = '#16a34a';
const INACTIVE = '#dc2626';

/** A student's photo on their page and on the form. */
export const PHOTO = 68;

export const look = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 40, gap: 14 },
  card: {
    borderRadius: 20,
    ...CARD_EDGE,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },
  photoRing: { padding: 3, borderRadius: PHOTO / 2 + 3, backgroundColor: SITE.teal100 },
  photo: { width: PHOTO, height: PHOTO, borderRadius: PHOTO / 2, resizeMode: 'cover', overflow: 'hidden' },
  photoEmpty: { alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal50 },
});

const s = StyleSheet.create({
  // How many
  summary: { padding: 16 },
  kicker: { fontSize: 11, lineHeight: 15, fontWeight: '600', letterSpacing: 0.8, color: SITE.muted },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', gap: 7, marginTop: 2, marginBottom: 10 },
  total: { fontFamily: FONT_HEADING, fontSize: 32, lineHeight: 40, fontWeight: '800', letterSpacing: -1, color: SITE.teal },
  totalText: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: SITE.ink },
  bar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: SITE.teal100 },
  tiles: { flexDirection: 'row', gap: 8, marginTop: 14 },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  tileValue: { fontFamily: FONT_HEADING, fontSize: 19, lineHeight: 24, fontWeight: '800', letterSpacing: -0.4 },
  tileLabel: { fontSize: 11.5, lineHeight: 16, color: SITE.muted },
  unseen: { opacity: 0 },

  // No one of the filter
  none: { alignItems: 'center', paddingHorizontal: 20, paddingVertical: 34 },
  noneIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  noneTitle: { marginTop: 14, fontFamily: FONT_HEADING, fontSize: 16, lineHeight: 21, fontWeight: '700', color: SITE.ink },
  noneText: { marginTop: 4, textAlign: 'center', fontSize: 13, lineHeight: 18, color: SITE.muted },

  // Who they are
  head: { alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 13 },
  state: {
    position: 'absolute',
    right: 3,
    bottom: 3,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    borderWidth: 2.5,
    borderColor: SITE.white,
  },
  photoInitial: { fontFamily: FONT_HEADING, fontSize: 27, fontWeight: '800', color: SITE.teal700 },
  headWords: { alignItems: 'center', gap: 1 },
  name: {
    textAlign: 'center',
    fontFamily: FONT_HEADING,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: SITE.ink,
  },
  line: { textAlign: 'center', fontSize: 13, lineHeight: 18, color: SITE.muted },

  // A block of the form
  form: { paddingHorizontal: 14, paddingTop: 16, paddingBottom: 16 },
  formTitle: {
    marginLeft: 4,
    fontFamily: FONT_HEADING,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
});
