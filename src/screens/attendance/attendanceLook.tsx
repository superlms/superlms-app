import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { FONT_HEADING } from '../../utils/appFont';
import { HEADER_LINE } from '../../utils/theme';
import { SITE } from '../more/siteLook';

/** What a student's Attendance and its Analytics share, in the sign-in screens' look. */

// The round button at either end of the header, as the sign-in screens' back.
export const RoundButton = ({
  icon,
  size,
  label,
  color = SITE.teal700,
  onPress,
}: {
  icon: string;
  size: number;
  label?: string;
  color?: string;
  onPress: () => void;
}) => (
  <TouchableOpacity style={s.round} activeOpacity={0.8} hitSlop={8} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
    <VectorIcon iconSet="Ionicons" iconName={icon} size={size} color={color} />
  </TouchableOpacity>
);

export interface HeaderButton {
  icon: string;
  label: string;
  onPress: () => void;
  size?: number;
}

/**
 * Back, the page's name in the middle, and a button on the right if it has one
 * (two, when `also` is given, stand side by side).
 * It stays put over what scrolls, on the thin line every header has.
 */
export const AttendanceHeader = ({
  title,
  onBack,
  right,
  also,
  busy,
}: {
  title: string;
  onBack: () => void;
  right?: HeaderButton;
  /** A second button, after the first. */
  also?: HeaderButton;
  /** A spinner on the right (when there is no button there). */
  busy?: boolean;
}) => (
  <View style={s.header}>
    <RoundButton icon="chevron-back" size={20} label="Back" onPress={onBack} />
    {/* As wide as the second button, so the name stays in the middle */}
    {also && <View style={s.side} />}
    <Text style={s.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
      {title}
    </Text>
    {right ? (
      <RoundButton icon={right.icon} size={right.size ?? 15} label={right.label} onPress={right.onPress} />
    ) : (
      <View style={s.side}>{busy && <ActivityIndicator size="small" color={SITE.teal} />}</View>
    )}
    {also && <RoundButton icon={also.icon} size={also.size ?? 15} label={also.label} onPress={also.onPress} />}
  </View>
);

/** The figures' tints: working, present, absent and holiday, four in a row. */
export const figureTiles = (n: { working: number; present: number; absent: number; holiday: number }) => [
  { label: 'Working', value: n.working, ink: SITE.ink, fill: '#f4f7f6' },
  { label: 'Present', value: n.present, ink: SITE.teal700, fill: '#e3f5f1' },
  { label: 'Absent', value: n.absent, ink: '#d02c4c', fill: '#fdeef1' },
  { label: 'Holiday', value: n.holiday, ink: SITE.muted, fill: '#f4f7f6' },
];

const s = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
    ...HEADER_LINE,
  },
  side: { width: 40 },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.white,
    borderWidth: 1,
    borderColor: 'rgba(13,148,136,0.14)',
    boxShadow: '0 6px 16px -6px rgba(12,38,32,0.25)',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FONT_HEADING,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: SITE.ink,
  },
});
