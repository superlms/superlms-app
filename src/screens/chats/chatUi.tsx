import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import moment from 'moment';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { FONT_HEADING } from '../../utils/appFont';
import { SITE } from '../more/siteLook';

/**
 * What the chat screens share, in the website's look: people as rows straight
 * on the page with a line between them, as Notifications are, and bubbles that
 * carry the content — theirs on white with barely an edge, mine on the
 * website's pale teal with the same dark text.
 */
export const chatColors = {
  surface: SITE.white, // incoming bubbles, the composer
  mine: SITE.teal100, // outgoing bubbles
  ink: SITE.ink, // message text
  sub: SITE.text, // secondary lines
  muted: SITE.muted, // times, day labels
  accent: SITE.teal700, // icons, links
};

// "Today", "Yesterday", or "14 Sep 2026".
export const dayLabelFor = (date?: string | null): string => {
  if (!date) return '';
  const d = moment(date);
  if (!d.isValid()) return '';
  if (d.isSame(moment(), 'day')) return 'Today';
  if (d.isSame(moment().subtract(1, 'day'), 'day')) return 'Yesterday';
  return d.format('DD MMM YYYY');
};

// A plain centred line between two days — not a pill.
export const DayLabel = ({ label }: { label: string }) => <Text style={s.dayLabel}>{label}</Text>;

/** A name's first letters, "RS" for Ravi Sharma. */
export const initials = (name?: string) =>
  (name ?? 'S')
    .split(' ')
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

/** A person's photo, or their initials on a pale teal disc; a tick on it once picked. */
export const ChatAvatar = ({
  name,
  uri,
  size = 46,
  picked,
}: {
  name?: string;
  uri?: string | null;
  size?: number;
  picked?: boolean;
}) => {
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View>
      {uri ? (
        <Image source={{ uri }} style={[s.photo, round]} resizeMethod="resize" />
      ) : (
        <View style={[s.disc, round]}>
          <Text style={[s.initials, { fontSize: Math.round(size * 0.34) }]}>{initials(name)}</Text>
        </View>
      )}
      {picked && (
        <View style={s.tick}>
          <VectorIcon iconSet="Ionicons" iconName="checkmark" size={11} color={SITE.white} />
        </View>
      )}
    </View>
  );
};

//  (RS)  Ravi Sharma                                   ›
//        Physics
// Someone to message or forward to; without `person`, a class with its icon.
export const PersonRow = ({
  title,
  detail,
  person,
  first,
  opens,
  picked,
  onPress,
}: {
  title: string;
  detail?: string | null;
  person?: { name: string; avatar: string | null };
  /** The list's first has no line over it. */
  first: boolean;
  /** A tap goes on to a page: an arrow at the end. */
  opens?: boolean;
  /** Given where rows are ticked rather than opened. */
  picked?: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    style={[chatStyles.row, picked && chatStyles.picked]}
    activeOpacity={0.7}
    onPress={onPress}
    accessibilityRole={picked === undefined ? 'button' : 'checkbox'}
    accessibilityState={picked === undefined ? undefined : { checked: picked }}
  >
    <View style={[chatStyles.item, !first && chatStyles.line]}>
      {person ? (
        <ChatAvatar name={person.name} uri={person.avatar} picked={picked} />
      ) : (
        <View style={[s.disc, s.classDisc]}>
          <VectorIcon iconSet="Ionicons" iconName="people" size={20} color={SITE.teal700} />
        </View>
      )}
      <View style={s.fill}>
        <Text style={s.name} numberOfLines={1}>
          {title}
        </Text>
        {!!detail && (
          <Text style={s.detail} numberOfLines={1}>
            {detail}
          </Text>
        )}
      </View>
      {opens && <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={16} color={SITE.hint} />}
    </View>
  </TouchableOpacity>
);

const NAME_W = ['52%', '40%', '60%', '46%', '34%'] as const;

/** The people while they load, at the heights of the real lines. */
export const PeopleSkeleton = ({ rows = 7 }: { rows?: number }) => (
  <View style={chatStyles.list}>
    {Array.from({ length: rows }, (_, i) => (
      <View key={i} style={chatStyles.row}>
        <View style={[chatStyles.item, i > 0 && chatStyles.line]}>
          <Skeleton width={46} height={46} radius={23} />
          <View style={s.fill}>
            <View style={s.skName}>
              <Skeleton width={NAME_W[i % NAME_W.length]} height={14} />
            </View>
            <View style={s.skDetail}>
              <Skeleton width="30%" height={11} />
            </View>
          </View>
        </View>
      </View>
    ))}
  </View>
);

export const chatStyles = StyleSheet.create({
  list: { flexGrow: 1, paddingTop: 4, paddingBottom: 32 },
  // Edge to edge, so a picked row is tinted across the whole page.
  row: { paddingHorizontal: 20 },
  picked: { backgroundColor: 'rgba(13,148,136,0.1)' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  line: { borderTopWidth: 1, borderTopColor: SITE.line },
});

const s = StyleSheet.create({
  fill: { flex: 1 },

  dayLabel: {
    alignSelf: 'center',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    color: SITE.muted,
    marginTop: 8,
    marginBottom: 10,
  },

  photo: { backgroundColor: SITE.teal50 },
  disc: { alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal100 },
  classDisc: { width: 46, height: 46, borderRadius: 23 },
  initials: { fontFamily: FONT_HEADING, fontWeight: '800', color: SITE.teal700 },
  tick: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 19,
    height: 19,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: SITE.white,
    backgroundColor: SITE.teal,
  },

  name: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: SITE.ink },
  detail: { marginTop: 2, fontSize: 13, lineHeight: 19, color: SITE.muted },

  skName: { height: 20, justifyContent: 'center' },
  skDetail: { height: 19, marginTop: 2, justifyContent: 'center' },
});
