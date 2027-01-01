import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { FONT_HEADING } from '../../utils/appFont';
import { SITE } from '../more/siteLook';

/**
 * Notifications in the website's look: under each day its notifications, straight
 * on the page with no card, a line between them. Announcements and the
 * calendar's events are drawn with the same pieces.
 */

export const NotificationDay = ({ title }: { title: string }) => <Text style={s.day}>{title}</Text>;

/**
 * The chips with their totals, and beside them what applies to the whole list.
 * Closer set than the other pages' tabs, so the two fit on a narrow phone; past
 * that the chips scroll and the link stays put.
 */
export const NotificationTabs = <T extends string>({
  tabs,
  active,
  onChange,
  action,
  onAction,
}: {
  tabs: { key: T; label: string }[];
  active: T;
  onChange: (key: T) => void;
  action?: string;
  onAction?: () => void;
}) => (
  <View style={s.bar}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={s.fill}
      contentContainerStyle={s.tabs}
    >
      {tabs.map(t => {
        const on = t.key === active;
        return (
          <TouchableOpacity
            key={t.key}
            style={[s.tab, on && s.tabOn]}
            activeOpacity={0.75}
            onPress={() => onChange(t.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
          >
            <Text style={[s.tabText, on && s.tabTextOn]}>{t.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
    {!!action && (
      <TouchableOpacity
        style={s.link}
        onPress={onAction}
        activeOpacity={0.6}
        hitSlop={8}
        accessibilityRole="button"
      >
        <Text style={s.linkText}>{action}</Text>
      </TouchableOpacity>
    )}
  </View>
);

//  (🔔)•  Exam Schedule Released
//         The mid-term timetable has been published for
//         all classes.
//         Exam · 2 hrs ago                            ›
//  While picking, the bell's place holds a tick, so the text never shifts.
export const NotificationRow = ({
  icon = 'notifications',
  title,
  body,
  kind,
  kindColor,
  time,
  unread,
  tinted,
  opens,
  attachment,
  first,
  selectionMode = false,
  selected = false,
  onPress,
  onLongPress,
}: {
  icon?: string;
  title: string;
  body?: string;
  kind?: string;
  /** The kind in a colour of its own: where a query stands. */
  kindColor?: string;
  time?: string;
  unread: boolean;
  /** The icon in teal though there is nothing to read: the calendar's events. */
  tinted?: boolean;
  /** A tap goes on to a page: an arrow at the end. */
  opens: boolean;
  /** Has a file: a clip after the time. */
  attachment?: boolean;
  /** The day's first has no line over it. */
  first: boolean;
  selectionMode?: boolean;
  selected?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}) => (
  <TouchableOpacity
    style={[s.row, selected && s.picked]}
    activeOpacity={0.75}
    onPress={onPress}
    onLongPress={onLongPress}
    delayLongPress={300}
    accessibilityRole={selectionMode ? 'checkbox' : 'button'}
    accessibilityState={selectionMode ? { checked: selected } : undefined}
    accessibilityLabel={[unread && 'Not read', title, body?.trim(), kind, time].filter(Boolean).join(', ')}
  >
    <View style={[s.item, !first && s.line]}>
      {selectionMode ? (
        <View style={s.slot}>
          <View style={[s.check, selected && s.checkOn]}>
            {selected && <VectorIcon iconSet="Ionicons" iconName="checkmark" size={15} color={SITE.white} />}
          </View>
        </View>
      ) : (
        <View style={[s.slot, s.disc, !unread && !tinted && s.discRead]}>
          <VectorIcon
            iconSet="Ionicons"
            iconName={icon}
            size={19}
            color={unread || tinted ? SITE.teal700 : SITE.muted}
          />
          {unread && <View style={s.dot} />}
        </View>
      )}
      <View style={s.fill}>
        <Text style={[s.title, unread && s.titleUnread]} numberOfLines={2}>
          {title}
        </Text>
        {!!body?.trim() && (
          <Text style={s.body} numberOfLines={3}>
            {body.trim()}
          </Text>
        )}
        <View style={s.foot}>
          <View style={s.metaLine}>
            <Text style={s.meta} numberOfLines={1}>
              {kindColor && kind ? (
                <>
                  <Text style={{ color: kindColor }}>{kind}</Text>
                  {time ? ` · ${time}` : ''}
                </>
              ) : (
                [kind, time].filter(Boolean).join(' · ')
              )}
            </Text>
            {attachment && <VectorIcon iconSet="Ionicons" iconName="attach" size={15} color={SITE.teal700} />}
          </View>
          {opens && !selectionMode && (
            <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={16} color={SITE.hint} />
          )}
        </View>
      </View>
    </View>
  </TouchableOpacity>
);

const TITLE_W = ['68%', '52%', '76%', '60%'];

/** A day and its notifications, while the inbox loads. */
export const NotificationSkeleton = ({ rows = 7 }: { rows?: number }) => (
  <View style={notificationStyles.list}>
    <View style={s.skDay}>
      <Skeleton width={62} height={13} />
    </View>
    {Array.from({ length: rows }, (_, i) => (
      <View key={i} style={s.row}>
        <View style={[s.item, i > 0 && s.line]}>
          <Skeleton width={42} height={42} radius={21} />
          <View style={s.fill}>
            <View style={s.skTitle}>
              <Skeleton width={TITLE_W[i % TITLE_W.length]} height={14} />
            </View>
            <View style={s.skBody}>
              <Skeleton width="92%" height={11} />
            </View>
            <View style={s.foot}>
              <Skeleton width={110} height={10} />
            </View>
          </View>
        </View>
      </View>
    ))}
  </View>
);

export const notificationStyles = StyleSheet.create({
  // Grows to the full height, so the empty part below it takes taps and a pull.
  list: { flexGrow: 1, paddingBottom: 32 },
});

const s = StyleSheet.create({
  fill: { flex: 1 },

  bar: { flexDirection: 'row', alignItems: 'center', paddingTop: 12 },
  tabs: { paddingLeft: 16, paddingRight: 8, gap: 6 },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
  },
  tabOn: { borderColor: SITE.teal, backgroundColor: SITE.teal },
  tabText: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: SITE.muted },
  tabTextOn: { color: SITE.white },
  link: { paddingLeft: 4, paddingRight: 16, paddingVertical: 8 },
  linkText: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: SITE.teal700 },

  day: {
    marginTop: 18,
    marginBottom: 2,
    marginHorizontal: 20,
    fontFamily: FONT_HEADING,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },

  // Edge to edge, so a picked row is tinted across the whole page.
  row: { paddingHorizontal: 20 },
  picked: { backgroundColor: SITE.teal100 },

  item: { flexDirection: 'row', gap: 12, paddingVertical: 14 },
  line: { borderTopWidth: 1, borderTopColor: SITE.line },

  slot: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  disc: { borderRadius: 21, backgroundColor: SITE.teal100 },
  discRead: { backgroundColor: '#e6ecea' },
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
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  checkOn: { borderColor: SITE.teal, backgroundColor: SITE.teal },

  title: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: SITE.ink },
  titleUnread: { fontWeight: '700' },
  body: { marginTop: 3, fontSize: 13, lineHeight: 19, color: SITE.text },
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    minHeight: 17,
    marginTop: 7,
  },
  metaLine: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  meta: { flexShrink: 1, fontSize: 12, lineHeight: 17, color: SITE.muted },

  // Skeleton boxes, at the heights of the real lines
  skDay: { height: 20, marginTop: 18, marginBottom: 2, marginHorizontal: 20, justifyContent: 'center' },
  skTitle: { height: 20, justifyContent: 'center' },
  skBody: { height: 19, marginTop: 3, justifyContent: 'center' },
});
