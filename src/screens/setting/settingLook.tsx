import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { NotificationDay } from '../notification/notificationLook';
import { SITE } from '../more/siteLook';

/**
 * Settings in the website's look, drawn as the Notifications list is: no card,
 * an icon on a pale teal disc leading each row and a line between them.
 */

/** Rows under a small heading, as a day's notifications are. */
export const SettingGroup = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View>
    <NotificationDay title={title} />
    <View style={s.rows}>{children}</View>
  </View>
);

//  (🔔)  Notifications                          (—●)
//        Homework & exam alerts
export const SettingRow = ({
  icon,
  title,
  description,
  trailing,
  first,
  onPress,
}: {
  icon: string;
  title: string;
  description: string;
  /** A switch at the end; an arrow when the row opens a page instead. */
  trailing?: React.ReactNode;
  /** The group's first has no line over it. */
  first?: boolean;
  onPress?: () => void;
}) => {
  const row = (
    <>
      <View style={s.disc}>
        <VectorIcon iconSet="Ionicons" iconName={icon} size={19} color={SITE.teal700} />
      </View>
      <View style={s.fill}>
        <Text style={s.title}>{title}</Text>
        <Text style={s.body}>{description}</Text>
      </View>
      {trailing ?? <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={16} color={SITE.hint} />}
    </>
  );
  const style = [s.row, !first && s.line];
  return onPress ? (
    <TouchableOpacity style={style} activeOpacity={0.7} onPress={onPress} accessibilityRole="button">
      {row}
    </TouchableOpacity>
  ) : (
    <View style={style}>{row}</View>
  );
};

const RowSkeleton = ({ width, first, toggle }: { width: number; first?: boolean; toggle?: boolean }) => (
  <View style={[s.row, !first && s.line]}>
    <Skeleton width={42} height={42} radius={21} />
    <View style={s.fill}>
      <View style={s.skTitle}>
        <Skeleton width={width} height={14} />
      </View>
      <View style={s.skBody}>
        <Skeleton width={width + 36} height={11} />
      </View>
    </View>
    {toggle && <Skeleton width={40} height={22} radius={11} />}
  </View>
);

/** The page while the settings are read: its own headings, the rows as bars. */
export const SettingsSkeleton = () => (
  <View style={settingStyles.list}>
    <SettingGroup title="Alerts">
      <RowSkeleton width={96} first toggle />
    </SettingGroup>
    <SettingGroup title="Security">
      <RowSkeleton width={116} first toggle />
      <RowSkeleton width={124} />
    </SettingGroup>
  </View>
);

export const settingStyles = StyleSheet.create({
  list: { flexGrow: 1, paddingBottom: 32 },
});

const s = StyleSheet.create({
  fill: { flex: 1 },
  rows: { paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  line: { borderTopWidth: 1, borderTopColor: SITE.edge },
  disc: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal100,
  },
  title: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: SITE.ink },
  body: { marginTop: 2, fontSize: 13, lineHeight: 19, color: SITE.muted },

  // Skeleton boxes, at the heights of the real lines
  skTitle: { height: 20, justifyContent: 'center' },
  skBody: { height: 19, marginTop: 2, justifyContent: 'center' },
});
