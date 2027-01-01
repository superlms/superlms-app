import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { FONT_HEADING } from '../../utils/appFont';
import { SITE } from '../more/siteLook';

/**
 * Notifications in the website's look: under each day a white card with its
 * notifications in it, a line between them. The card is drawn a row at a time —
 * the first rounds its top, the last its bottom — so that a long inbox still
 * only draws the rows on screen.
 */

export const NotificationDay = ({ title }: { title: string }) => <Text style={s.day}>{title}</Text>;

/** What the list shows on the left, and what applies to all of it on the right. */
export const NotificationBar = ({
  text,
  action,
  onAction,
}: {
  text: string;
  action?: string;
  onAction?: () => void;
}) => (
  <View style={s.bar}>
    <Text style={s.barText}>{text}</Text>
    {!!action && (
      <TouchableOpacity onPress={onAction} activeOpacity={0.6} hitSlop={10} accessibilityRole="button">
        <Text style={s.barLink}>{action}</Text>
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
  title,
  body,
  kind,
  time,
  unread,
  opens,
  first,
  last,
  selectionMode,
  selected,
  onPress,
  onLongPress,
}: {
  title: string;
  body?: string;
  kind?: string;
  time?: string;
  unread: boolean;
  /** A tap goes on to a page: an arrow at the end. */
  opens: boolean;
  first: boolean;
  last: boolean;
  selectionMode: boolean;
  selected: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) => (
  <TouchableOpacity
    style={[s.side, first && s.top, last && s.bottom, selected && s.picked]}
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
        <View style={[s.slot, s.disc, !unread && s.discRead]}>
          <VectorIcon
            iconSet="Ionicons"
            iconName="notifications"
            size={19}
            color={unread ? SITE.teal700 : SITE.muted}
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
          <Text style={s.meta} numberOfLines={1}>
            {[kind, time].filter(Boolean).join(' · ')}
          </Text>
          {opens && !selectionMode && (
            <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={16} color={SITE.hint} />
          )}
        </View>
      </View>
    </View>
  </TouchableOpacity>
);

const TITLE_W = ['68%', '52%', '76%', '60%'];

/** The line under the tabs, a day and its notifications, while the inbox loads. */
export const NotificationSkeleton = ({ rows = 7 }: { rows?: number }) => (
  <View>
    <View style={s.bar}>
      <Skeleton width={70} height={12} />
      <Skeleton width={88} height={12} />
    </View>
    <View style={notificationStyles.list}>
      <View style={s.skDay}>
        <Skeleton width={62} height={13} />
      </View>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={[s.side, i === 0 && s.top, i === rows - 1 && s.bottom]}>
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
  </View>
);

export const notificationStyles = StyleSheet.create({
  // Grows to the full height, so the empty part below it takes taps and a pull.
  list: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 32 },
});

const s = StyleSheet.create({
  fill: { flex: 1 },

  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 32,
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  barText: { flexShrink: 1, fontSize: 13, lineHeight: 18, color: SITE.muted },
  barLink: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: SITE.teal700 },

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

  // The day's card, a row of it at a time
  side: {
    paddingHorizontal: 14,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
  },
  top: { borderTopWidth: 1, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  bottom: { borderBottomWidth: 1, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  picked: { backgroundColor: SITE.teal50 },

  item: { flexDirection: 'row', gap: 12, paddingVertical: 14 },
  line: { borderTopWidth: 1, borderTopColor: SITE.edge },

  slot: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  disc: { borderRadius: 21, backgroundColor: SITE.teal50 },
  discRead: { backgroundColor: '#f4f7f6' },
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
  meta: { flexShrink: 1, fontSize: 12, lineHeight: 17, color: SITE.muted },

  // Skeleton boxes, at the heights of the real lines
  skDay: { height: 20, marginTop: 16, marginBottom: 10, marginLeft: 4, justifyContent: 'center' },
  skTitle: { height: 20, justifyContent: 'center' },
  skBody: { height: 19, marginTop: 3, justifyContent: 'center' },
});
