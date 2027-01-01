import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { FONT_HEADING } from '../../utils/appFont';
import { AMBER, AMBER_FILL, FeeBar, FeeTile, FeeTiles, QUIET_FILL, ROSE, ROSE_FILL, ROW_LINE } from '../fees/feesLook';
import { SITE } from '../more/siteLook';

/**
 * What a teacher's Salaries is built from, in the website's look, as their
 * Profile and a student's Fees are: white rounded cards on the page's soft
 * glow, the sum that matters large, and hairlines between the rows of a card.
 */

/** The card a page opens on: the sum, how much of it is paid, the figures. */
export const SalaryHero = ({
  label,
  value,
  caption,
  pct,
  tiles,
}: {
  label: string;
  value: string;
  caption?: string | null;
  /** Without it there is no bar. */
  pct?: number;
  tiles: FeeTile[];
}) => (
  <View style={s.card}>
    <Text style={s.heroLabel}>{label}</Text>
    <Text style={s.sum} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
      {value}
    </Text>
    {!!caption && <Text style={s.small}>{caption}</Text>}
    {pct !== undefined && (
      <View style={s.bar}>
        <View style={s.barFill}>
          <FeeBar pct={pct} />
        </View>
        <Text style={s.barPct}>{pct}% paid</Text>
      </View>
    )}
    <FeeTiles items={tiles} />
  </View>
);

export const SalaryCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View style={s.card}>
    <Text style={s.title}>{title}</Text>
    {children}
  </View>
);

/** A line of a card: what it is, a smaller line under it, and its amount. */
export const SalaryRow = ({
  label,
  tag,
  sub,
  value,
  note,
  tone,
  onPress,
  first,
}: {
  label: string;
  tag?: string | null;
  sub?: string | null;
  value: string;
  /** Under the amount. */
  note?: string | null;
  /** The note's: paid, or paid beyond the salary. */
  tone?: 'teal' | 'amber';
  onPress?: () => void;
  first?: boolean;
}) => (
  <TouchableOpacity
    style={[s.row, !first && s.rule]}
    activeOpacity={0.6}
    disabled={!onPress}
    onPress={onPress}
    accessibilityRole={onPress ? 'button' : undefined}
  >
    <View style={s.rowBody}>
      <View style={s.labelLine}>
        <Text style={s.label}>{label}</Text>
        {!!tag && <Text style={s.tag}>{tag}</Text>}
      </View>
      {!!sub && <Text style={s.small}>{sub}</Text>}
    </View>
    <View style={s.rowEnd}>
      <Text style={s.value}>{value}</Text>
      {!!note && <Text style={[s.small, s.end, tone === 'teal' && s.teal, tone === 'amber' && s.amber]}>{note}</Text>}
    </View>
    {!!onPress && <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={14} color={SITE.hint} />}
  </TouchableOpacity>
);

/** The sum of a card's rows, at its foot. */
export const SalaryTotal = ({ label, value, note }: { label: string; value: string; note?: string | null }) => (
  <View style={s.total}>
    <Text style={s.totalLabel}>{label}</Text>
    <View style={s.rowEnd}>
      <Text style={s.totalValue}>{value}</Text>
      {!!note && <Text style={s.small}>{note}</Text>}
    </View>
  </View>
);

/** The days of a month by their mark, side by side. */
export const DayTiles = ({ present, absent, half, leave }: { present: number; absent: number; half: number; leave: number }) => (
  <View style={s.days}>
    {[
      { label: 'Present', value: present, ink: SITE.teal700, fill: SITE.teal50 },
      { label: 'Absent', value: absent, ink: ROSE, fill: ROSE_FILL },
      { label: 'Half', value: half, ink: AMBER, fill: AMBER_FILL },
      { label: 'Leave', value: leave, ink: SITE.ink, fill: QUIET_FILL },
    ].map(d => (
      <View key={d.label} style={[s.day, { backgroundColor: d.fill }]}>
        <Text style={[s.dayValue, { color: d.ink }]}>{d.value}</Text>
        <Text style={s.dayLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
          {d.label}
        </Text>
      </View>
    ))}
  </View>
);

export const SalaryNote = ({ children }: { children: React.ReactNode }) => <Text style={s.note}>{children}</Text>;

/** Nothing to show: a plain icon, what is missing, and when it will be here. */
export const SalaryEmpty = ({ icon, title, sub }: { icon: string; title: string; sub: string }) => (
  <View style={s.empty}>
    <VectorIcon iconSet="Ionicons" iconName={icon} size={28} color={SITE.teal} />
    <Text style={s.emptyTitle}>{title}</Text>
    <Text style={s.emptySub}>{sub}</Text>
  </View>
);

// ── Loading ──────────────────────────────────────────────────────────────────
/** The page as it will be: the sum, the teacher's details, then the months. */
export const SalariesSkeleton = () => (
  <>
    <View style={s.card}>
      <Skeleton width={110} height={12} />
      <Skeleton width={170} height={34} style={s.skSum} />
      <Skeleton width="100%" height={8} radius={4} style={s.skBar} />
      <View style={s.days}>
        {[0, 1].map(i => (
          <View key={i} style={[s.day, s.skTile]}>
            <Skeleton width={50} height={11} />
            <Skeleton width={84} height={18} />
          </View>
        ))}
      </View>
    </View>
    {[3, 5].map(rows => (
      <View key={rows} style={s.card}>
        <Skeleton width={130} height={16} style={s.skTitle} />
        {Array.from({ length: rows }, (_, i) => (
          <View key={i} style={[s.row, i > 0 && s.rule]}>
            <View style={[s.rowBody, s.skLines]}>
              <Skeleton width="55%" height={14} />
              <Skeleton width="80%" height={11} />
            </View>
            <Skeleton width={64} height={14} />
          </View>
        ))}
      </View>
    ))}
  </>
);

const s = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },
  title: {
    marginBottom: 4,
    fontFamily: FONT_HEADING,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  small: { fontSize: 12, lineHeight: 17, color: SITE.muted },
  end: { textAlign: 'right' },
  teal: { fontWeight: '600', color: SITE.teal700 },
  amber: { fontWeight: '600', color: AMBER },

  // The sum the page opens on
  heroLabel: { fontSize: 13, lineHeight: 18, color: SITE.muted },
  sum: {
    fontFamily: FONT_HEADING,
    fontSize: 36,
    lineHeight: 46,
    fontWeight: '800',
    letterSpacing: -1.1,
    color: SITE.teal,
  },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  barFill: { flex: 1 },
  barPct: { fontSize: 12.5, fontWeight: '600', color: SITE.teal700 },

  // A line
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  rule: { borderTopWidth: 1, borderTopColor: ROW_LINE },
  rowBody: { flex: 1, gap: 2 },
  labelLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
  label: { fontSize: 14.5, lineHeight: 20, fontWeight: '600', color: SITE.ink },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: 999,
    overflow: 'hidden',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '600',
    color: SITE.teal700,
    backgroundColor: SITE.teal50,
  },
  rowEnd: { alignItems: 'flex-end', gap: 2 },
  value: { fontSize: 14.5, lineHeight: 20, fontWeight: '700', color: SITE.ink },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: SITE.teal50,
  },
  totalLabel: { flexShrink: 1, fontSize: 13, fontWeight: '600', color: SITE.ink },
  totalValue: { fontFamily: FONT_HEADING, fontSize: 16, lineHeight: 21, fontWeight: '800', color: SITE.teal700 },

  // The days
  days: { flexDirection: 'row', gap: 8, marginTop: 10 },
  day: { flex: 1, alignItems: 'center', paddingHorizontal: 4, paddingVertical: 10, borderRadius: 14 },
  dayValue: { fontFamily: FONT_HEADING, fontSize: 18, lineHeight: 24, fontWeight: '800' },
  dayLabel: { fontSize: 12, lineHeight: 16, color: SITE.muted },
  note: { marginTop: 10, fontSize: 12.5, lineHeight: 18, color: SITE.muted },

  empty: { alignItems: 'center', gap: 4, paddingHorizontal: 16, paddingVertical: 22 },
  emptyTitle: {
    marginTop: 6,
    textAlign: 'center',
    fontFamily: FONT_HEADING,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    color: SITE.ink,
  },
  emptySub: { textAlign: 'center', fontSize: 13, lineHeight: 19, color: SITE.muted },

  // Loading
  skSum: { marginTop: 10 },
  skBar: { marginTop: 16, marginBottom: 6 },
  skTile: { alignItems: 'flex-start', gap: 7, paddingHorizontal: 12, backgroundColor: QUIET_FILL },
  skTitle: { marginBottom: 6 },
  skLines: { gap: 8 },
});
