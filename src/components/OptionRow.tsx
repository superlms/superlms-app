import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { POP_COLORS } from './popLook';
import VectorIcon from './VectorIcon';

/**
 * One choice in a list to choose from — the same in every selector of the app
 * (user's ask of 2026-12-31): the bottom sheets, the dropdowns' cards and the
 * lists inside a form. The chosen one sits on a pale teal rounded row with a tick.
 *
 *   ╭──────────────────────────────╮
 *   │ Mathematics (10th A)       ✓ │
 *   ╰──────────────────────────────╯
 *     English (9th B)
 */
export const OptionRow = ({
  label,
  note,
  sub,
  no,
  active,
  multi,
  onPress,
}: {
  label: string;
  /** Right after the label, smaller and in brackets: a subject's class and section. */
  note?: string | null;
  /** On a line of its own, under the label. */
  sub?: string | null;
  /** Its number in the list, before the label. */
  no?: number;
  active: boolean;
  /** Several can be chosen: each row has a box that ticks. */
  multi?: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    style={[s.row, active && s.rowOn]}
    activeOpacity={0.6}
    onPress={onPress}
    accessibilityRole={multi ? 'checkbox' : 'button'}
    accessibilityState={multi ? { checked: active } : { selected: active }}
  >
    {multi && (
      <VectorIcon
        iconSet="Ionicons"
        iconName={active ? 'checkbox' : 'square-outline'}
        size={20}
        color={active ? POP_COLORS.teal : POP_COLORS.muted}
      />
    )}
    {no != null && <Text style={[s.no, active && s.noOn]}>{no}</Text>}
    <View style={s.body}>
      <OptionLabel label={label} note={note} style={[s.label, active && s.labelOn]} />
      {!!sub && <Text style={s.sub}>{sub}</Text>}
    </View>
    {active && !multi && (
      <VectorIcon iconSet="Ionicons" iconName="checkmark-circle" size={20} color={POP_COLORS.teal} />
    )}
  </TouchableOpacity>
);

/** "Mathematics (10th A)", the brackets in smaller, quieter letters — in a row, and in the field once chosen. */
export const OptionLabel = ({
  label,
  note,
  style,
  numberOfLines,
}: {
  label: string;
  note?: string | null;
  style?: React.ComponentProps<typeof Text>['style'];
  numberOfLines?: number;
}) => (
  <Text style={style} numberOfLines={numberOfLines}>
    {label}
    {!!note && <Text style={s.note}>{` (${note})`}</Text>}
  </Text>
);

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    marginBottom: 2,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
  },
  rowOn: { backgroundColor: '#effaf7' },
  body: { flex: 1 },
  label: { fontSize: 15, lineHeight: 21, fontWeight: '500', color: POP_COLORS.ink },
  labelOn: { fontWeight: '600', color: POP_COLORS.teal700 },
  note: { fontSize: 12, fontWeight: '400', color: POP_COLORS.muted },
  sub: { marginTop: 1, fontSize: 12.5, lineHeight: 17, color: POP_COLORS.muted },
  no: { minWidth: 18, fontSize: 13, color: POP_COLORS.muted },
  noOn: { color: POP_COLORS.teal700 },
});
