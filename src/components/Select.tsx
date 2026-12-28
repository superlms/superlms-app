import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { usePopBlur } from './popBlur';
import { POP, POP_COLORS } from './popLook';
import { theme, onThemeChange } from '../utils/theme';
import VectorIcon from './VectorIcon';

export interface SelectOption {
  label: string;
  value: string | number;
}

interface Props {
  label?: string;
  placeholder?: string;
  value?: string | number | null;
  options: SelectOption[];
  onChange: (value: string | number) => void;
  disabled?: boolean;
  /** The box outlined only, with no fill — for forms drawn that way. */
  plain?: boolean;
  /** Once something is chosen, the outline turns the accent colour. */
  markChosen?: boolean;
  /** The label set into the box's top border instead of over it (outlined forms, on a card-coloured page). */
  notched?: boolean;
  /** A small star after a notched label: the form needs it. */
  required?: boolean;
  /** What is wrong with the choice (notched forms): outlined red, said under it. */
  error?: string | null;
}

// Labelled dropdown: a pressable box that opens a modal list. Replaces the chip
// pickers on admin forms so long option lists (classes, routes) stay compact.
const Select = ({
  label,
  placeholder = 'Select',
  value,
  options,
  onChange,
  disabled,
  plain,
  markChosen,
  notched,
  required,
  error,
}: Props) => {
  const [open, setOpen] = useState(false);
  usePopBlur(open);
  const selected = options.find(o => o.value === value);
  const wrong = notched && !!error;

  return (
    <View style={notched ? styles.notchedWrap : styles.wrap}>
      {!!label && !notched && <Text style={styles.label}>{label}</Text>}
      <TouchableOpacity
        style={[
          styles.box,
          (plain || notched) && styles.boxPlain,
          notched && styles.boxNotched,
          (markChosen && !!selected) || (notched && open) ? styles.boxChosen : null,
          wrong && styles.boxError,
          disabled && styles.boxDisabled,
        ]}
        activeOpacity={0.7}
        disabled={disabled}
        onPress={() => setOpen(true)}
      >
        <Text style={[styles.value, notched && styles.valueNotched, !selected && styles.placeholder]} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        <VectorIcon iconSet="Ionicons" iconName="chevron-down" size={notched ? 16 : 18} color={theme.colors.textMuted} />
      </TouchableOpacity>
      {!!label && notched && (
        <View style={styles.notchLabelWrap} pointerEvents="none">
          <Text style={[styles.notchLabel, open && styles.notchLabelOpen, wrong && styles.notchLabelError]} numberOfLines={1}>
            {label}
            {required && <Text style={styles.star}> *</Text>}
          </Text>
        </View>
      )}
      {wrong && <Text style={styles.error}>{error}</Text>}

      {/* The choices, on the app's centred card: the name, a line, then the rows */}
      <Modal transparent visible={open} animationType="fade" statusBarTranslucent onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{label || placeholder}</Text>
            <View style={styles.sheetRule} />
            <ScrollView
              style={styles.sheetList}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {options.length === 0 && <Text style={styles.empty}>No options</Text>}
              {options.map((o, i) => {
                const active = o.value === value;
                return (
                  <TouchableOpacity
                    key={String(o.value)}
                    style={[styles.row, i < options.length - 1 && styles.rowLine]}
                    activeOpacity={0.6}
                    onPress={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                  >
                    <Text style={[styles.rowText, active && styles.rowTextActive]}>{o.label}</Text>
                    {active && (
                      <VectorIcon iconSet="Ionicons" iconName="checkmark" size={17} color={POP_COLORS.teal700} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TouchableOpacity style={styles.cancel} activeOpacity={0.6} onPress={() => setOpen(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default Select;

const __mk_styles = () =>
  StyleSheet.create({
    wrap: { marginTop: 12 },
    label: { fontSize: 12, fontWeight: '700', color: theme.colors.textSecondary, marginBottom: 6 },
    // Notched: room above for the label that sits in the border, and the
    // outlined fields' height and padding.
    notchedWrap: { marginTop: 16 },
    boxNotched: {
      minHeight: 44,
      paddingHorizontal: 13,
      paddingVertical: 9,
      borderRadius: 10,
      borderWidth: StyleSheet.hairlineWidth * 2,
    },
    valueNotched: { fontSize: 14 },
    boxError: { borderColor: theme.colors.danger },
    notchLabelError: { color: theme.colors.danger },
    error: { fontSize: 11, color: theme.colors.danger, marginTop: 4, marginLeft: 14 },
    notchLabelWrap: { position: 'absolute', top: -8, left: 9, right: 9, flexDirection: 'row' },
    notchLabel: {
      flexShrink: 1,
      paddingHorizontal: 5,
      backgroundColor: theme.colors.card,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '500',
      color: theme.colors.textSecondary,
    },
    notchLabelOpen: { color: theme.colors.primary },
    star: { color: theme.colors.danger },
    box: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 11,
      backgroundColor: theme.colors.background,
    },
    boxPlain: { backgroundColor: 'transparent' },
    boxChosen: { borderColor: theme.colors.primary },
    boxDisabled: { opacity: 0.5 },
    value: { flex: 1, fontSize: 14, color: theme.colors.textPrimary, marginRight: 8 },
    placeholder: { color: theme.colors.textMuted },
    // The choices: the app's popup card (components/popLook).
    overlay: POP.overlay,
    sheet: { ...POP.card, maxWidth: 290, maxHeight: '66%' },
    sheetTitle: { ...POP.title, paddingBottom: 12 },
    sheetRule: { height: 1, marginHorizontal: -22, backgroundColor: POP_COLORS.line },
    sheetList: { flexGrow: 0, flexShrink: 1 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 44,
    },
    rowLine: { borderBottomWidth: 1, borderBottomColor: POP_COLORS.line },
    rowText: { flex: 1, fontSize: 14, color: POP_COLORS.ink, marginRight: 8 },
    rowTextActive: { color: POP_COLORS.teal700, fontWeight: '600' },
    empty: { fontSize: 13, color: theme.colors.textMuted, textAlign: 'center', paddingVertical: 20 },
    cancel: { ...POP.btn, ...POP.ghost, marginTop: 14 },
    cancelText: POP.btnTextGhost,
  });

let styles = __mk_styles();
onThemeChange(() => {
  styles = __mk_styles();
});
