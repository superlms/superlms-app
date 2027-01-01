import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { TransferIcon } from '../../components/TransferToast';
import { FONT_HEADING } from '../../utils/appFont';
import { useDocumentDownload } from '../more/docUi';
import { SITE } from '../more/siteLook';

/**
 * An announcement's own page, drawn as the Notifications list is: straight on
 * the page with no card, a line between its parts — the title and when it was
 * posted, the description, its files and who posted it. The student's, the
 * teacher's and the admin's pages share these, and a calendar event's does too;
 * their lists are made of Notifications' own rows (notificationLook).
 */

/** Its title, and when it was posted. */
export const AnnouncementHead = ({
  title,
  date,
  icon = 'megaphone',
  children,
}: {
  title: string;
  date?: string;
  icon?: string;
  /** More lines under the date. */
  children?: React.ReactNode;
}) => (
  <View style={s.head}>
    <View style={s.disc}>
      <VectorIcon iconSet="Ionicons" iconName={icon} size={19} color={SITE.teal700} />
    </View>
    <View style={s.fill}>
      <Text style={s.headTitle}>{title}</Text>
      {!!date && <Text style={s.when}>{date}</Text>}
      {children}
    </View>
  </View>
);

/** A part of the page under a line, with its name on top. */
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
export const AnnouncementFact = ({ label, value }: { label: string; value: string }) => (
  <View style={s.fact}>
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
    <View style={s.line}>
      {files.map((f, i) => {
        const busy = downloading === f.url;
        return (
          <TouchableOpacity
            key={f.name}
            style={[s.file, i > 0 && s.line]}
            activeOpacity={0.7}
            disabled={busy}
            onPress={() => download(f.url, title || f.name, f.url, f.ext)}
            accessibilityRole="button"
            accessibilityLabel={`Download ${f.name}`}
          >
            <View style={s.disc}>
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
    <View style={s.head}>
      <Skeleton width={42} height={42} radius={21} />
      <View style={s.fill}>
        <View style={s.skTitle}>
          <Skeleton width="74%" height={16} />
        </View>
        <View style={s.skWhen}>
          <Skeleton width={140} height={10} />
        </View>
      </View>
    </View>
    <View style={[s.section, s.line]}>
      <View style={s.skSection}>
        <Skeleton width={92} height={13} />
      </View>
      {(['100%', '94%', '97%', '58%'] as const).map(w => (
        <View key={w} style={s.skLine}>
          <Skeleton width={w} height={12} />
        </View>
      ))}
    </View>
    <View style={[s.section, s.line]}>
      <View style={s.skSection}>
        <Skeleton width={74} height={13} />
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
);

export const announcementStyles = StyleSheet.create({
  // On the margins of the Notifications list.
  page: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 32 },
});

const s = StyleSheet.create({
  fill: { flex: 1 },
  // Lighter than the list's lines.
  line: { borderTopWidth: 1, borderTopColor: SITE.edge },
  disc: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal100,
  },

  head: { flexDirection: 'row', gap: 12, paddingVertical: 14 },
  headTitle: { fontSize: 17, lineHeight: 23, fontWeight: '700', color: SITE.ink },
  when: { marginTop: 4, fontSize: 12, lineHeight: 17, color: SITE.muted },

  section: { paddingVertical: 14 },
  sectionTitle: {
    marginBottom: 6,
    fontFamily: FONT_HEADING,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  text: { fontSize: 14, lineHeight: 22, color: SITE.text },

  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 4 },
  factLabel: { fontSize: 13, lineHeight: 20, color: SITE.muted },
  factValue: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    textAlign: 'right',
    color: SITE.ink,
  },

  poster: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: SITE.teal100 },
  avatarLetter: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: FONT_HEADING, fontSize: 17, fontWeight: '800', color: SITE.teal700 },
  posterName: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: SITE.ink },
  posterLine: { marginTop: 1, fontSize: 12, lineHeight: 17, color: SITE.muted },

  file: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  fileName: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: SITE.ink },
  fileLine: { fontSize: 12, lineHeight: 17, color: SITE.muted },

  // Loading, at the heights of the real lines
  skTitle: { height: 23, justifyContent: 'center' },
  skWhen: { height: 17, marginTop: 4, justifyContent: 'center' },
  skSection: { height: 20, marginBottom: 6, justifyContent: 'center' },
  skLine: { height: 22, justifyContent: 'center' },
  skPoster: { gap: 7 },
});
