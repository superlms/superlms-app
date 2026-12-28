import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from './VectorIcon';
import { POP, POP_COLORS } from './popLook';
import { theme, onThemeChange } from '../utils/theme';

export interface FilterOption { label: string; value: any }
export interface FilterSection {
  key: string;
  title: string;
  options: FilterOption[];
  value: any;
  onChange: (v: any) => void;
}

// Header-anchored filter overlay: opened from a filter icon in the Header, it
// drops a card from the top-right with single-select chip groups. Selecting a
// chip applies immediately (onChange); "Clear" resets every section.
const FilterSheet = ({
  visible, onClose, sections, onClear,
}: {
  visible: boolean;
  onClose: () => void;
  sections: FilterSection[];
  onClear?: () => void;
}) => {
  if (!visible) return null;
  return (
    <View style={s.overlay}>
      <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
      <View style={s.card}>
        <View style={s.head}>
          <Text style={s.title}>Filters</Text>
          <TouchableOpacity onPress={onClose}><VectorIcon iconSet="Ionicons" iconName="close" size={20} color={theme.colors.textMuted} /></TouchableOpacity>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {sections.map(sec => (
            <View key={sec.key} style={s.section}>
              <Text style={s.sectionTitle}>{sec.title}</Text>
              <View style={s.chipWrap}>
                {sec.options.map(o => {
                  const active = sec.value === o.value;
                  return (
                    <TouchableOpacity key={String(o.value)} style={[s.chip, active && s.chipActive]}
                      onPress={() => sec.onChange(o.value)} activeOpacity={0.8}>
                      <Text style={[s.chipText, active && s.chipTextActive]}>{o.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
        <View style={s.actions}>
          {onClear && (
            <TouchableOpacity style={[s.btn, s.btnGhost]} onPress={onClear} activeOpacity={0.85}>
              <Text style={s.btnGhostText}>Clear</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={[s.btn, s.btnPrimary]} onPress={onClose} activeOpacity={0.9}>
            <Text style={s.btnPrimaryText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default FilterSheet;

const __mk = () => StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 60, elevation: 60, backgroundColor: POP.overlay.backgroundColor, alignItems: 'flex-end', justifyContent: 'flex-start', paddingTop: 60, paddingRight: 10 },
  card: { ...POP.card, width: '84%', maxWidth: 320, maxHeight: '76%', padding: 16 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  title: POP.title,
  section: { marginTop: 10 },
  sectionTitle: { fontSize: 12, fontWeight: '600', color: POP_COLORS.muted, marginBottom: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: POP_COLORS.white, borderWidth: 1, borderColor: POP_COLORS.edge },
  chipActive: { backgroundColor: 'rgba(13,148,136,0.10)', borderColor: POP_COLORS.teal },
  chipText: { fontSize: 12, fontWeight: '500', color: POP_COLORS.ink },
  chipTextActive: { color: POP_COLORS.teal700 },
  actions: POP.actions,
  btn: { ...POP.btn, flex: 1 },
  btnGhost: POP.ghost,
  btnGhostText: POP.btnTextGhost,
  btnPrimary: POP.primary,
  btnPrimaryText: POP.btnText,
});

let s = __mk();
onThemeChange(() => { s = __mk(); });
