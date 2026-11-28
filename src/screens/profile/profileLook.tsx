import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { UploadStatus } from '../../components/TransferToast';
import { FONT_HEADING } from '../../utils/appFont';
import { SITE } from '../more/siteLook';

/**
 * The Profile page's pieces (student and teacher): a clean, compact list in
 * the website's colours — the look the user picked on 2026-11-28.
 *
 *   ┌──────────────────────────────────┐
 *   │ (photo)  AARAV SHARMA            │
 *   │          Class 2 A · Roll 12     │
 *   │          The Demo School         │
 *   └──────────────────────────────────┘
 *    PERSONAL
 *    Mobile                  98xxxx14
 *    Date of birth         12/05/2017
 *
 * The head: one white card, the photo on the left (a teacher's with a camera
 * mark, to change it), the name in the display face, a teal line and a grey
 * one. Each section: a small grey heading over a white card of slim rows —
 * the field's name on the left, its value on the right.
 */

export const ProfileHead = ({
  image,
  initial,
  name,
  line,
  sub,
  onPhotoPress,
  uploading,
}: {
  image?: string | null;
  initial: string;
  name: string;
  /** Teal, under the name: "Class 2 A · Roll 12", "Teacher · Employee ID 7". */
  line?: string | null;
  /** Grey, under that: the school. */
  sub?: string | null;
  /** A teacher changes their photo from here: the camera mark shows. */
  onPhotoPress?: () => void;
  uploading?: boolean;
}) => {
  const photo = (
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
  );

  return (
    <View style={[s.card, s.head]}>
      {onPhotoPress ? (
        <TouchableOpacity activeOpacity={0.85} onPress={onPhotoPress} disabled={uploading}>
          {photo}
          {!uploading && (
            <View style={s.camera}>
              <VectorIcon iconSet="Ionicons" iconName="camera" size={12} color={SITE.white} />
            </View>
          )}
        </TouchableOpacity>
      ) : (
        photo
      )}
      <View style={s.headText}>
        <Text style={s.name} numberOfLines={2}>
          {name}
        </Text>
        {!!line && (
          <Text style={s.line} numberOfLines={1}>
            {line}
          </Text>
        )}
        {!!sub && (
          <Text style={s.sub} numberOfLines={1}>
            {sub}
          </Text>
        )}
      </View>
    </View>
  );
};

/** A section: its heading, then one card of slim rows (empty rows already left out). */
export const DetailGroup = ({ title, rows }: { title: string; rows: [string, string][] }) =>
  rows.length ? (
    <View>
      <Text style={s.groupTitle}>{title}</Text>
      <View style={[s.card, s.group]}>
        {rows.map(([label, value], i) => (
          <View key={label} style={[s.row, i < rows.length - 1 && s.rowLine]}>
            <Text style={s.rowLabel}>{label}</Text>
            <Text style={s.rowValue} selectable>
              {value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  ) : null;

const PHOTO = 72;

const s = StyleSheet.create({
  card: {
    backgroundColor: SITE.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: SITE.edge,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 10px 24px -20px rgba(12,38,32,0.35)',
  },

  // Head
  head: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16 },
  photoRing: { padding: 3, borderRadius: PHOTO / 2 + 3, backgroundColor: SITE.teal100 },
  photo: { width: PHOTO, height: PHOTO, borderRadius: PHOTO / 2, resizeMode: 'cover' },
  photoEmpty: { backgroundColor: SITE.teal50, alignItems: 'center', justifyContent: 'center' },
  photoInitial: { fontFamily: FONT_HEADING, fontSize: 28, fontWeight: '800', color: SITE.teal700 },
  photoBusy: {
    position: 'absolute',
    top: 3,
    left: 3,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  camera: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: SITE.white,
    backgroundColor: SITE.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: { flex: 1, gap: 3 },
  name: {
    fontFamily: FONT_HEADING,
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: SITE.ink,
  },
  line: { fontSize: 13.5, fontWeight: '600', color: SITE.teal700 },
  sub: { fontSize: 13, color: SITE.muted },

  // Sections
  groupTitle: {
    marginBottom: 8,
    marginLeft: 4,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: SITE.muted,
  },
  group: { paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 16, paddingVertical: 12 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: '#eef2f0' },
  rowLabel: { width: '40%', fontSize: 14, lineHeight: 20, color: SITE.muted },
  rowValue: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '600', color: SITE.ink, textAlign: 'right' },
});
