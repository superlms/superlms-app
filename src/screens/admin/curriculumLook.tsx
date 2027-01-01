import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { FONT_HEADING } from '../../utils/appFont';
import { contentForm as form } from '../content/contentUi';
import { CARD_EDGE, SITE } from '../more/siteLook';
import { FieldPair, OutlinedField } from '../teacherStudents/outlinedFormUi';

/** What the admin's Syllabus and Content pages and their forms share, in the website's look. */

/** A choice as a pill that opens a sheet: the class, the section, the subject. */
export const PickPill = ({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) => (
  <TouchableOpacity
    style={[s.pill, active && s.pillOn]}
    activeOpacity={0.75}
    onPress={onPress}
    accessibilityRole="button"
  >
    <Text style={[s.pillText, active && s.pillTextOn]} numberOfLines={1}>
      {label}
    </Text>
    <VectorIcon iconSet="Ionicons" iconName="chevron-down" size={13} color={active ? SITE.teal700 : SITE.hint} />
  </TouchableOpacity>
);

export const PickPills = ({ children }: { children: React.ReactNode }) => <View style={s.pills}>{children}</View>;

/** The school's totals, side by side in one card. */
export const TotalsCard = ({ items }: { items: { label: string; value?: number }[] }) => (
  <View style={s.totals}>
    {items.map((it, i) => (
      <View key={it.label} style={[s.figure, i > 0 && s.figureLine]}>
        <Text style={s.figureValue}>{it.value ?? '—'}</Text>
        <Text style={s.figureLabel}>{it.label}</Text>
      </View>
    ))}
  </View>
);

export interface SetFormRow {
  id: number | null;
  name: string;
  order: string;
}

/**
 * A subject's chapters or a chapter's topics as one set to rename, reorder, add
 * to and take off: a card each, and Add another under them.
 */
export const SetRows = ({
  what,
  rows,
  onChange,
  onRemove,
  onAdd,
}: {
  /** "Chapter" or "Topic". */
  what: string;
  rows: SetFormRow[];
  onChange: (i: number, patch: { name?: string; order?: string }) => void;
  onRemove: (i: number) => void;
  onAdd: () => void;
}) => (
  <>
    {rows.map((r, i) => (
      <View key={r.id ?? `new-${i}`} style={[form.card, s.row]}>
        <View style={s.rowHead}>
          <Text style={s.rowTitle}>{`${what} ${i + 1}`}</Text>
          <View style={[s.state, !!r.id && s.stateSaved]}>
            <Text style={[s.stateText, !!r.id && s.stateTextSaved]}>{r.id ? 'Saved' : 'New'}</Text>
          </View>
          <TouchableOpacity
            style={s.remove}
            onPress={() => onRemove(i)}
            hitSlop={8}
            activeOpacity={0.6}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${what.toLowerCase()} ${i + 1}`}
          >
            <VectorIcon iconSet="Ionicons" iconName="close" size={17} color={SITE.muted} />
          </TouchableOpacity>
        </View>
        <FieldPair>
          <View style={s.name}>
            <OutlinedField
              label="Name"
              value={r.name}
              onChangeText={(v: string) => onChange(i, { name: v })}
              placeholder={`${what} name`}
              maxLength={255}
            />
          </View>
          <View style={s.order}>
            <OutlinedField
              label="Order"
              value={r.order}
              onChangeText={(v: string) => onChange(i, { order: v.replace(/\D/g, '') })}
              keyboardType="number-pad"
              maxLength={4}
            />
          </View>
        </FieldPair>
      </View>
    ))}

    <TouchableOpacity style={s.add} onPress={onAdd} activeOpacity={0.75} accessibilityRole="button">
      <VectorIcon iconSet="Ionicons" iconName="add" size={18} color={SITE.teal700} />
      <Text style={s.addText}>{`Add another ${what.toLowerCase()}`}</Text>
    </TouchableOpacity>
  </>
);

/** What a save stopped at. */
export const FormErrorLine = ({ children }: { children?: string }) =>
  children ? <Text style={s.error}>{children}</Text> : null;

const s = StyleSheet.create({
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingTop: 14 },
  pill: {
    maxWidth: '100%',
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 15,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  pillOn: { borderColor: SITE.teal, backgroundColor: SITE.teal50 },
  pillText: { flexShrink: 1, fontSize: 13.5, fontWeight: '600', color: SITE.muted },
  pillTextOn: { color: SITE.teal700 },

  totals: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 14,
    paddingVertical: 14,
    borderRadius: 20,
    ...CARD_EDGE,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },
  figure: { flex: 1, alignItems: 'center', gap: 1 },
  figureLine: { borderLeftWidth: 1, borderLeftColor: SITE.edge },
  figureValue: {
    fontFamily: FONT_HEADING,
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: SITE.teal,
  },
  figureLabel: { fontSize: 12, lineHeight: 17, color: SITE.muted },

  row: { gap: 0 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 4 },
  rowTitle: {
    fontFamily: FONT_HEADING,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  state: { paddingHorizontal: 9, paddingVertical: 2, borderRadius: 999, backgroundColor: SITE.teal50 },
  stateSaved: { backgroundColor: '#f4f7f6' },
  stateText: { fontSize: 11.5, lineHeight: 16, fontWeight: '600', color: SITE.teal700 },
  stateTextSaved: { color: SITE.muted },
  remove: {
    width: 32,
    height: 32,
    marginLeft: 'auto',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f4f7f6',
  },
  name: { flex: 1 },
  order: { width: 88 },

  add: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 24,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: SITE.teal,
  },
  addText: { fontSize: 14, fontWeight: '600', color: SITE.teal700 },

  error: { marginLeft: 6, fontSize: 13, lineHeight: 18, color: SITE.red },
});
