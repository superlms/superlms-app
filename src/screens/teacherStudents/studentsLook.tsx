import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import CroppedPhoto from '../../components/CroppedPhoto';
import { Skeleton } from '../../components/Skeleton';
import { FONT_HEADING } from '../../utils/appFont';
import type { StudentRow } from '../../api/teacherStudentApi';
import { Words } from '../homework/homeworkUi';
import { SITE } from '../more/siteLook';

/**
 * A class teacher's Students in the website's look, as their Profile and
 * Subjects are: how many there are in one card, the class in another, a
 * student's page and form in a white card per section.
 */

// ── How many, and of which class ─────────────────────────────────────────────
export const StudentsSummary = ({ count, of, skeleton }: { count: number; of: string; skeleton?: boolean }) => (
  <View style={[look.card, s.summary]}>
    <Words skeleton={skeleton} style={s.total}>{count}</Words>
    <View style={look.fill}>
      <Words skeleton={skeleton} style={s.summaryTitle}>{count === 1 ? 'student' : 'students'}</Words>
      {!!of && <Words skeleton={skeleton} style={s.summarySub}>{of}</Words>}
    </View>
  </View>
);

// ── A student's page: who they are ───────────────────────────────────────────
export const StudentHead = ({
  name,
  line,
  image,
  circle,
  onPhotoPress,
  skeleton,
}: {
  name: string;
  /** Under the name: their class. */
  line?: string;
  image?: string | null;
  /** The circle set on the photo with Profile, if one is. */
  circle?: StudentRow['photo_circle'];
  onPhotoPress?: () => void;
  skeleton?: boolean;
}) => (
  <View style={[look.card, s.head]}>
    {skeleton ? (
      <Skeleton width={PHOTO + 8} height={PHOTO + 8} radius={PHOTO / 2 + 4} />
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

/** A student's photo on their page and on the form. */
export const PHOTO = 92;

export const look = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 40, gap: 14 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },
  photoRing: { padding: 4, borderRadius: PHOTO / 2 + 4, backgroundColor: SITE.teal100 },
  photo: { width: PHOTO, height: PHOTO, borderRadius: PHOTO / 2, resizeMode: 'cover', overflow: 'hidden' },
  photoEmpty: { alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal50 },
});

const s = StyleSheet.create({
  // How many
  summary: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 12 },
  total: {
    fontFamily: FONT_HEADING,
    fontSize: 36,
    lineHeight: 44,
    fontWeight: '800',
    letterSpacing: -1.2,
    color: SITE.teal,
  },
  summaryTitle: { fontSize: 14.5, lineHeight: 20, fontWeight: '600', color: SITE.ink },
  summarySub: { marginTop: 1, fontSize: 12.5, lineHeight: 17, color: SITE.muted },

  // Who they are
  head: { alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 18 },
  photoInitial: { fontFamily: FONT_HEADING, fontSize: 36, fontWeight: '800', color: SITE.teal700 },
  headWords: { alignItems: 'center', gap: 3 },
  name: {
    textAlign: 'center',
    fontFamily: FONT_HEADING,
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: SITE.ink,
  },
  line: { textAlign: 'center', fontSize: 13.5, lineHeight: 19, color: SITE.muted },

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
