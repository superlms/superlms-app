import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { SkeletonIcon } from '../../components/Skeleton';
import { FONT_HEADING } from '../../utils/appFont';
import type { SyllabusChapter, SyllabusTopic } from '../../api/contentApi';
import { examStyles } from '../exam/examLook';
import { CARD_EDGE, SITE } from '../more/siteLook';

/** The pieces the study-content screens share. */

export const hasMaterial = (t: SyllabusTopic) =>
  !!(t.content?.trim() || t.imageUrl || t.pdfUrl || t.link?.trim());

// "3 with material", or "No material yet" — for the summary line.
export const materialSummary = (chapters: SyllabusChapter[]) => {
  const n = chapters.reduce((sum, c) => sum + c.topics.filter(hasMaterial).length, 0);
  return n > 0 ? `${n} with material` : 'No material yet';
};

// What a topic holds, as the icon for each kind: notes, image, link, PDF —
// grey boxes the size of those icons in a skeleton.
export const MaterialMarks = ({ topic, skeleton }: { topic: SyllabusTopic; skeleton?: boolean }) => {
  const icons = [
    topic.content?.trim() ? 'reader-outline' : null,
    topic.imageUrl ? 'image-outline' : null,
    topic.link?.trim() ? 'link-outline' : null,
    topic.pdfUrl ? 'document-attach-outline' : null,
  ].filter(Boolean) as string[];

  return (
    <View style={s.marks}>
      {icons.map(icon =>
        skeleton ? (
          <SkeletonIcon key={icon} iconName={icon} size={15} />
        ) : (
          <VectorIcon key={icon} iconSet="Ionicons" iconName={icon} size={15} color={SITE.muted} />
        ),
      )}
    </View>
  );
};

// ── What the screens draw while loading before their first load ─────────────
// An ordinary subject's chapters, each with a few topics, some with material.
const sampleTopic = (id: number, name: string, material: boolean) => ({
  id,
  name,
  order: id,
  content: material ? '·' : null,
  imageUrl: null,
  pdfUrl: material && id % 2 === 0 ? '·' : null,
  link: null,
});

export const SAMPLE_CHAPTERS: SyllabusChapter[] = [
  ['Introduction', ['Overview', 'Key terms', 'Examples']],
  ['Basic Concepts', ['Definitions', 'Properties', 'Practice questions']],
  ['Applications', ['Everyday uses', 'Worked problems']],
  ['Revision', ['Summary', 'Important questions']],
].map(([name, topics], i) => ({
  id: -(i + 1),
  name: name as string,
  description: null,
  order: i + 1,
  topics: (topics as string[]).map((t, j) => sampleTopic(-(i * 10 + j + 1), t, j === 0)),
}));

// ── Rows ─────────────────────────────────────────────────────────────────────
const Disc = ({ icon }: { icon: string }) => (
  <View style={s.disc}>
    <VectorIcon iconSet="Ionicons" iconName={icon} size={19} color={SITE.teal700} />
  </View>
);

// A link or a document that opens outside the app, as a row of a card.
export const ResourceRow = ({
  icon,
  title,
  sub,
  onPress,
  first,
}: {
  icon: string;
  title: string;
  sub?: string;
  onPress: () => void;
  first?: boolean;
}) => (
  <TouchableOpacity
    style={[examStyles.row, !first && examStyles.rowLine]}
    activeOpacity={0.7}
    onPress={onPress}
    accessibilityRole="link"
  >
    <Disc icon={icon} />
    <View style={s.fill}>
      <Text style={s.rowTitle}>{title}</Text>
      {!!sub && (
        <Text style={s.rowSub} numberOfLines={1}>
          {sub}
        </Text>
      )}
    </View>
    <VectorIcon iconSet="Ionicons" iconName="open-outline" size={17} color={SITE.teal700} />
  </TouchableOpacity>
);

/**
 * An image or a PDF in a form: dashed while there is none, a tap picking one;
 * outlined in teal once there is, with a cross to take it off.
 */
export const AttachRow = ({
  icon,
  title,
  line,
  on,
  onPress,
  onRemove,
}: {
  icon: string;
  title: string;
  line: string;
  /** There is a file. */
  on: boolean;
  onPress?: () => void;
  onRemove?: () => void;
}) => (
  <TouchableOpacity
    style={[s.attach, on && s.attachOn]}
    activeOpacity={0.7}
    onPress={onPress}
    disabled={!onPress}
    accessibilityRole="button"
  >
    <Disc icon={icon} />
    <View style={s.fill}>
      <Text style={s.attachTitle} numberOfLines={1}>
        {title}
      </Text>
      <Text style={s.attachLine}>{line}</Text>
    </View>
    {!!onRemove && (
      <TouchableOpacity
        style={s.attachRemove}
        onPress={onRemove}
        hitSlop={8}
        activeOpacity={0.6}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${title}`}
      >
        <VectorIcon iconSet="Ionicons" iconName="close" size={17} color={SITE.muted} />
      </TouchableOpacity>
    )}
  </TouchableOpacity>
);

/** The forms' pages, a teacher's and the admin's: cards of pill fields, and the save under them. */
export const contentForm = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32, gap: 14 },
  card: {
    padding: 14,
    gap: 13,
    borderRadius: 24,
    ...CARD_EDGE,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },
  // For fields that bring the room over them (OutlinedField)
  tight: { gap: 0, paddingTop: 2 },
  cardTitle: {
    marginLeft: 4,
    fontFamily: FONT_HEADING,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  note: { marginHorizontal: 4, fontSize: 12.5, lineHeight: 18, color: SITE.muted },
  save: {
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal,
  },
  saveText: { fontSize: 16, fontWeight: '600', color: SITE.white },
});

const s = StyleSheet.create({
  fill: { flex: 1 },
  marks: { flexDirection: 'row', alignItems: 'center', gap: 6 },

  disc: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  rowTitle: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: SITE.ink },
  rowSub: { marginTop: 1, fontSize: 12.5, lineHeight: 17, color: SITE.muted },

  attach: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  attachOn: { borderStyle: 'solid', borderColor: SITE.teal },
  attachTitle: { fontSize: 14, fontWeight: '600', color: SITE.ink },
  attachLine: { marginTop: 1, fontSize: 12.5, color: SITE.muted },
  attachRemove: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f4f7f6',
  },
});
