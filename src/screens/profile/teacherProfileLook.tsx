import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { UploadStatus } from '../../components/TransferToast';
import { FONT_HEADING } from '../../utils/appFont';
import { SITE } from '../more/siteLook';

/**
 * The teacher's Profile in the website's look, as their Subjects and Homework
 * are: the teacher in one centred card, then a white card per section, each
 * field with its icon on a pale teal disc, its name small and its value under it.
 */

// ── The teacher ──────────────────────────────────────────────────────────────
export const TeacherHead = ({
  image,
  initial,
  name,
  username,
  onPhotoPress,
  uploading,
}: {
  image?: string | null;
  initial: string;
  name: string;
  /** What they sign in with. */
  username?: string | null;
  onPhotoPress: () => void;
  uploading: boolean;
}) => (
  <View style={[s.card, s.head]}>
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPhotoPress}
      disabled={uploading}
      accessibilityRole="button"
      accessibilityLabel="Change profile photo"
    >
      <View style={s.photoRing}>
        {image ? (
          <Image source={{ uri: image }} style={s.photo} />
        ) : (
          <View style={[s.photo, s.photoEmpty]}>
            <Text style={s.photoInitial}>{initial}</Text>
          </View>
        )}
        {uploading && <UploadStatus compact color={SITE.white} style={[s.photo, s.photoBusy]} />}
      </View>
      {!uploading && (
        <View style={s.camera}>
          <VectorIcon iconSet="Ionicons" iconName="camera" size={14} color={SITE.white} />
        </View>
      )}
    </TouchableOpacity>

    <Text style={s.name} numberOfLines={2}>
      {name}
    </Text>
    {!!username && (
      <Text style={s.username} numberOfLines={1}>
        {username}
      </Text>
    )}
  </View>
);

// ── A section ────────────────────────────────────────────────────────────────
export interface Field {
  label: string;
  icon: string;
  value: string;
  /** Short enough to share its line with the next short one. */
  half?: boolean;
}

// The fields line by line: two short ones that follow each other share a line.
const toLines = (fields: Field[]) => {
  const lines: Field[][] = [];
  fields.forEach(f => {
    const last = lines[lines.length - 1];
    if (f.half && last?.length === 1 && last[0].half) last.push(f);
    else lines.push([f]);
  });
  return lines;
};

/** A section's card; nothing at all when the school has filled none of it. */
export const FieldCard = ({ title, fields }: { title: string; fields: Field[] }) =>
  fields.length ? (
    <View style={[s.card, s.section]}>
      <Text style={s.title}>{title}</Text>
      {toLines(fields).map((line, i) => (
        <View key={line[0].label} style={[s.line, i > 0 && s.lineRule]}>
          {line.map(f => (
            <View key={f.label} style={s.field}>
              <View style={s.icon}>
                <VectorIcon iconSet="Ionicons" iconName={f.icon} size={16} color={SITE.teal700} />
              </View>
              <View style={s.words}>
                <Text style={s.label}>{f.label}</Text>
                <Text style={s.value} selectable>
                  {f.value}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  ) : null;

// ── Loading ──────────────────────────────────────────────────────────────────
/** The page as it will be: the teacher's card, then a card per section. */
export const TeacherProfileSkeleton = ({ sections }: { sections: { title: string; lines: number }[] }) => (
  <View style={s.page}>
    <View style={[s.card, s.head]}>
      <Skeleton width={PHOTO + 8} height={PHOTO + 8} radius={PHOTO / 2 + 4} />
      <Skeleton width={170} height={20} style={s.skName} />
      <Skeleton width={130} height={13} style={s.skUsername} />
    </View>
    {sections.map(sec => (
      <View key={sec.title} style={[s.card, s.section]}>
        <Text style={s.title}>{sec.title}</Text>
        {Array.from({ length: sec.lines }, (_, i) => (
          <View key={i} style={[s.line, i > 0 && s.lineRule]}>
            <Skeleton width={ICON} height={ICON} radius={ICON / 2} />
            <View style={s.skWords}>
              <Skeleton width={74} height={11} />
              <Skeleton width={i % 2 ? '45%' : '65%'} height={14} />
            </View>
          </View>
        ))}
      </View>
    ))}
  </View>
);

const PHOTO = 92;
const ICON = 34;

const s = StyleSheet.create({
  page: { paddingHorizontal: 16, paddingTop: 14, gap: 14 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },

  // The teacher
  head: { alignItems: 'center', paddingHorizontal: 18, paddingTop: 22, paddingBottom: 18 },
  photoRing: { padding: 4, borderRadius: PHOTO / 2 + 4, backgroundColor: SITE.teal100 },
  photo: { width: PHOTO, height: PHOTO, borderRadius: PHOTO / 2, resizeMode: 'cover' },
  photoEmpty: { backgroundColor: SITE.teal50, alignItems: 'center', justifyContent: 'center' },
  photoInitial: { fontFamily: FONT_HEADING, fontSize: 36, fontWeight: '800', color: SITE.teal700 },
  photoBusy: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  camera: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: SITE.white,
    backgroundColor: SITE.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    marginTop: 14,
    textAlign: 'center',
    fontFamily: FONT_HEADING,
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: SITE.ink,
  },
  username: { marginTop: 3, textAlign: 'center', fontSize: 13.5, lineHeight: 19, color: SITE.muted },

  // A section
  section: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
  title: {
    marginBottom: 4,
    fontFamily: FONT_HEADING,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  lineRule: { borderTopWidth: 1, borderTopColor: '#eef2f0' },
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11 },
  icon: {
    width: ICON,
    height: ICON,
    borderRadius: ICON / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  words: { flex: 1, gap: 1 },
  label: { fontSize: 12, lineHeight: 16, color: SITE.muted },
  value: { fontSize: 14.5, lineHeight: 20, fontWeight: '600', color: SITE.ink },

  // Loading
  skName: { marginTop: 17 },
  skUsername: { marginTop: 9 },
  skWords: { flex: 1, gap: 8 },
});
