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
import { OptionRow } from './OptionRow';
import { SITE, useSiteLook } from '../screens/more/siteLook';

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
  // A notched box on a page in the website's look: a pill, as the fields around it.
  const web = useSiteLook() && !!notched;
  const on = web && (open || !!selected);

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
          web && look.box,
          on && look.boxOn,
          web && wrong && look.boxError,
          disabled && styles.boxDisabled,
        ]}
        activeOpacity={0.7}
        disabled={disabled}
        onPress={() => setOpen(true)}
      >
        <Text style={[styles.value, notched && styles.valueNotched, !selected && styles.placeholder, web && look.value, web && !selected && look.placeholder]} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        <VectorIcon iconSet="Ionicons" iconName="chevron-down" size={notched ? 16 : 18} color={web ? (selected ? SITE.teal700 : SITE.hint) : theme.colors.textMuted} />
      </TouchableOpacity>
      {!!label && notched && (
        <View style={[styles.notchLabelWrap, web && look.labelWrap]} pointerEvents="none">
          <Text
            style={[
              styles.notchLabel,
              open && styles.notchLabelOpen,
              wrong && styles.notchLabelError,
              web && look.label,
              on && look.labelOn,
              web && wrong && look.labelError,
            ]}
            numberOfLines={1}
          >
            {label}
            {required && <Text style={styles.star}> *</Text>}
          </Text>
        </View>
      )}
      {wrong && <Text style={[styles.error, web && look.error]}>{error}</Text>}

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
              {options.map(o => (
                <OptionRow
                  key={String(o.value)}
                  label={o.label}
                  active={o.value === value}
                  onPress={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                />
              ))}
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
    // The rows' own padding brings their words under the title.
    sheetList: { flexGrow: 0, flexShrink: 1, marginHorizontal: -14, marginTop: 8 },
    empty: { fontSize: 13, color: theme.colors.textMuted, textAlign: 'center', paddingVertical: 20 },
    cancel: { ...POP.btn, ...POP.ghost, marginTop: 14 },
    cancelText: POP.btnTextGhost,
  });

let styles = __mk_styles();
onThemeChange(() => {
  styles = __mk_styles();
});

// The website's look for a notched box, over the styles above.
const look = StyleSheet.create({
  box: { minHeight: 50, paddingHorizontal: 16, borderWidth: 1.5, borderRadius: 25, borderColor: SITE.line, backgroundColor: SITE.white },
  boxOn: { borderColor: SITE.teal },
  boxError: { borderColor: SITE.red },
  value: { fontSize: 14.5, color: SITE.ink },
  placeholder: { color: SITE.hint },
  labelWrap: { left: 12, right: 12 },
  label: { backgroundColor: SITE.white, fontWeight: '600', color: SITE.label },
  labelOn: { color: SITE.teal700 },
  labelError: { color: SITE.red },
  error: { marginLeft: 17, color: SITE.red },
});
