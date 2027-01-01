import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { TransferIcon } from '../../components/TransferToast';
import { FONT_HEADING } from '../../utils/appFont';
import { useDocumentDownload } from '../more/docUi';
import { SITE } from '../more/siteLook';

/**
 * Announcements in the website's look: a card per day with its announcements in
 * it, a line between them, and on its own page one card — the title, the
 * description with its files, and who posted it, a line between each. The student's, the
 * teacher's and the admin's screens share these; Notifications and the calendar
 * keep the plain rows of inboxUi.
 */

// ── The list ─────────────────────────────────────────────────────────────────
/** A day: its name, then its announcements in one card. */
export const AnnouncementDay = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View>
    <Text style={s.day}>{title}</Text>
    <View style={s.card}>{children}</View>
  </View>
);

//  (📣)•  Exam Schedule Released
//         The mid-term timetable has been published for
//         all classes. Please check …
//         Everyone · 2 hrs ago  📎                     ›
export const AnnouncementRow = ({
  first,
  title,
  body,
  kind,
  time,
  unread,
  attachment,
  onPress,
}: {
  /** The day's first has no line over it. */
  first?: boolean;
  title: string;
  body?: string;
  /** Who it went to — the admin's list. */
  kind?: string;
  time?: string;
  /** Not opened yet: a green dot on the icon. */
  unread?: boolean;
  attachment?: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    style={[s.item, !first && s.line]}
    activeOpacity={0.75}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={[unread && 'Not read', title, kind, time].filter(Boolean).join(', ')}
  >
    <View style={s.disc}>
      <VectorIcon iconSet="Ionicons" iconName="megaphone" size={19} color={SITE.teal700} />
      {unread && <View style={s.dot} />}
    </View>
    <View style={s.fill}>
      <Text style={s.itemTitle} numberOfLines={2}>
        {title}
      </Text>
      {!!body?.trim() && (
        <Text style={s.itemBody} numberOfLines={2}>
          {body.trim()}
        </Text>
      )}
      <View style={s.foot}>
        <Text style={s.meta} numberOfLines={1}>
          {[kind, time].filter(Boolean).join(' · ')}
        </Text>
        {attachment && <VectorIcon iconSet="Ionicons" iconName="attach" size={15} color={SITE.teal700} />}
        <View style={s.fill} />
        <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={16} color={SITE.hint} />
      </View>
    </View>
  </TouchableOpacity>
);

const TITLE_W = ['68%', '52%', '76%', '60%'];

/** A day and its announcements, while the list loads. */
export const AnnouncementListSkeleton = ({ rows = 6 }: { rows?: number }) => (
  <View style={announcementStyles.list}>
    <View style={s.skDay}>
      <Skeleton width={62} height={13} />
    </View>
    <View style={s.card}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={[s.item, i > 0 && s.line]}>
          <Skeleton width={42} height={42} radius={21} />
          <View style={s.fill}>
            <View style={s.skTitle}>
              <Skeleton width={TITLE_W[i % TITLE_W.length]} height={14} />
            </View>
            <View style={s.skBody}>
              <Skeleton width="96%" height={11} />
              <Skeleton width="64%" height={11} />
            </View>
            <View style={s.foot}>
              <Skeleton width={84} height={10} />
            </View>
          </View>
        </View>
      ))}
    </View>
  </View>
);

// ── One announcement ─────────────────────────────────────────────────────────
/** The card everything about it is in. */
export const AnnouncementBody = ({ children }: { children: React.ReactNode }) => (
  <View style={s.card}>{children}</View>
);

/** Its title, and when it was posted. */
export const AnnouncementHead = ({ title, date }: { title: string; date?: string }) => (
  <View style={s.head}>
    <View style={[s.disc, s.headDisc]}>
      <VectorIcon iconSet="Ionicons" iconName="megaphone" size={22} color={SITE.teal700} />
    </View>
    <Text style={s.headTitle}>{title}</Text>
    {!!date && (
      <View style={s.when}>
        <VectorIcon iconSet="Ionicons" iconName="time-outline" size={14} color={SITE.teal700} />
        <Text style={s.whenText}>{date}</Text>
      </View>
    )}
  </View>
);

/** A part of the card under a line, with its name on top. */
export const AnnouncementSection = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View style={[s.section, s.line]}>
    <Text style={s.sectionTitle}>{title}</Text>
    {children}
  </View>
);

export const AnnouncementText = ({ children }: { children: string }) => (
  <Text style={s.text}>{children}</Text>
);

/** A fact in a section: its name on the left, what it is on the right. */
export const AnnouncementFact = ({
  label,
  value,
  first,
}: {
  label: string;
  value: string;
  first?: boolean;
}) => (
  <View style={[s.fact, !first && s.factLine]}>
    <Text style={s.factLabel}>{label}</Text>
    <Text style={s.factValue}>{value}</Text>
  </View>
);

export const AnnouncementPoster = ({
  name,
  line,
  avatar,
}: {
  name: string;
  line?: string;
  avatar?: string;
}) => (
  <View style={s.poster}>
    {avatar ? (
      <Image source={{ uri: avatar }} style={s.avatar} />
    ) : (
      <View style={[s.avatar, s.avatarLetter]}>
        <Text style={s.avatarText}>{Array.from(name)[0]?.toUpperCase()}</Text>
      </View>
    )}
    <View style={s.fill}>
      <Text style={s.posterName}>{name}</Text>
      {!!line && <Text style={s.posterLine}>{line}</Text>}
    </View>
  </View>
);

/**
 * The announcement's image and PDF, whichever it has, a row each. A tap saves
 * the file to the phone's Downloads, named after the announcement.
 */
export const AnnouncementFiles = ({
  title,
  imageUrl,
  pdfUrl,
}: {
  title: string;
  imageUrl?: string | null;
  pdfUrl?: string | null;
}) => {
  const { downloading, download } = useDocumentDownload();
  const files = [
    { url: imageUrl, name: 'Image', icon: 'image-outline', ext: 'jpg' },
    { url: pdfUrl, name: 'PDF', icon: 'document-text-outline', ext: 'pdf' },
  ].filter((f): f is { url: string; name: string; icon: string; ext: string } => !!f.url);
  if (files.length === 0) return null;

  return (
    <View style={s.files}>
      {files.map(f => {
        const busy = downloading === f.url;
        return (
          <TouchableOpacity
            key={f.name}
            style={s.file}
            activeOpacity={0.7}
            disabled={busy}
            onPress={() => download(f.url, title || f.name, f.url, f.ext)}
            accessibilityRole="button"
            accessibilityLabel={`Download ${f.name}`}
          >
            <View style={s.fileIcon}>
              <VectorIcon iconSet="Ionicons" iconName={f.icon} size={19} color={SITE.teal700} />
            </View>
            <View style={s.fill}>
              <Text style={s.fileName}>{f.name}</Text>
              <Text style={s.fileLine}>{busy ? 'Downloading' : 'Tap to download'}</Text>
            </View>
            {busy ? (
              <TransferIcon kind="download" size={18} color={SITE.teal700} />
            ) : (
              <VectorIcon iconSet="Ionicons" iconName="download-outline" size={19} color={SITE.teal700} />
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

/** The page while it loads: the title, the description and the poster. */
export const AnnouncementPageSkeleton = () => (
  <View style={announcementStyles.page}>
    <View style={s.card}>
      <View style={s.head}>
        <Skeleton width={50} height={50} radius={25} />
        <View style={s.skHeadTitle}>
          <Skeleton width="74%" height={18} />
        </View>
        <Skeleton width={150} height={12} />
      </View>
      <View style={[s.section, s.line]}>
        <View style={s.skSection}>
          <Skeleton width={96} height={14} />
        </View>
        {(['100%', '94%', '97%', '58%'] as const).map(w => (
          <View key={w} style={s.skLine}>
            <Skeleton width={w} height={12} />
          </View>
        ))}
      </View>
      <View style={[s.section, s.line]}>
        <View style={s.skSection}>
          <Skeleton width={78} height={14} />
        </View>
        <View style={s.poster}>
          <Skeleton width={42} height={42} radius={21} />
          <View style={[s.fill, s.skPoster]}>
            <Skeleton width={58} height={13} />
            <Skeleton width={150} height={11} />
          </View>
        </View>
      </View>
    </View>
  </View>
);

/** What the screens lay their cards in. */
export const announcementStyles = StyleSheet.create({
  // Grows to the full height, so the empty part below it takes a pull.
  list: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 32 },
  page: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32, gap: 12 },
});

const s = StyleSheet.create({
  fill: { flex: 1 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },

  // List
  day: {
    marginTop: 16,
    marginBottom: 10,
    marginLeft: 4,
    fontFamily: FONT_HEADING,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  // Inset in its card, so the lines between stop short of its edges.
  item: { flexDirection: 'row', gap: 12, marginHorizontal: 14, paddingVertical: 14 },
  line: { borderTopWidth: 1, borderTopColor: SITE.edge },
  disc: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  dot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: SITE.white,
    backgroundColor: SITE.green,
  },
  itemTitle: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: SITE.ink },
  itemBody: { marginTop: 3, fontSize: 13, lineHeight: 19, color: SITE.text },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 17, marginTop: 7 },
  meta: { flexShrink: 1, fontSize: 12, lineHeight: 17, color: SITE.muted },

  // Page
  head: { alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 20 },
  headDisc: { width: 50, height: 50, borderRadius: 25 },
  headTitle: {
    fontFamily: FONT_HEADING,
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
    textAlign: 'center',
    color: SITE.ink,
  },
  when: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  whenText: { fontSize: 12.5, lineHeight: 17, fontWeight: '500', color: SITE.teal700 },

  section: { marginHorizontal: 16, paddingVertical: 16 },
  sectionTitle: {
    marginBottom: 8,
    fontFamily: FONT_HEADING,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  text: { fontSize: 14.5, lineHeight: 23, color: SITE.text },

  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 9 },
  factLine: { borderTopWidth: 1, borderTopColor: '#edf2f0' },
  factLabel: { fontSize: 13.5, lineHeight: 20, color: SITE.muted },
  factValue: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'right',
    color: SITE.ink,
  },

  poster: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: SITE.teal50 },
  avatarLetter: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: FONT_HEADING, fontSize: 17, fontWeight: '800', color: SITE.teal700 },
  posterName: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: SITE.ink },
  posterLine: { marginTop: 1, fontSize: 12.5, lineHeight: 18, color: SITE.muted },

  files: { gap: 8, marginTop: 14 },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
  },
  fileIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  fileName: { fontSize: 14, lineHeight: 19, fontWeight: '600', color: SITE.ink },
  fileLine: { fontSize: 12, lineHeight: 17, color: SITE.muted },

  // Loading, at the heights of the real lines
  skDay: { height: 20, marginTop: 16, marginBottom: 10, marginLeft: 4, justifyContent: 'center' },
  skTitle: { height: 20, justifyContent: 'center' },
  skBody: { height: 38, marginTop: 3, justifyContent: 'space-evenly' },
  skHeadTitle: { height: 26, width: '100%', alignItems: 'center', justifyContent: 'center' },
  skSection: { height: 22, marginBottom: 8, justifyContent: 'center' },
  skLine: { height: 23, justifyContent: 'center' },
  skPoster: { gap: 7 },
});
