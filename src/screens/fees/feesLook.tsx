import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { FONT_HEADING } from '../../utils/appFont';
import { SITE } from '../more/siteLook';

/**
 * What a student's Fees is built from, in the sign-in screens' look (user's ask
 * of 2026-12-28), as Attendance is: white rounded cards on the page's soft glow,
 * the sum that matters large in the website's display face, teal for what is
 * paid or can be pressed, and rose only for what is late.
 */

/** Late or not accepted: the ink, and the tint behind it. */
export const ROSE = '#d02c4c';
export const ROSE_FILL = '#fdeef1';
/** Part paid, or waiting. */
export const AMBER = '#a15c07';
export const AMBER_FILL = '#fdf0d5';
/** Nothing to say: a tile's quiet grey. */
export const QUIET_FILL = '#f4f7f6';
/** The hairline between rows inside a card. */
export const ROW_LINE = '#edf2f0';

/** Keeps each ₹ on the same line as its amount. */
export const whole = (text: string) => text.replace(/₹ /g, '₹\u00A0');

const clamp = (pct: number) => Math.min(100, Math.max(0, pct || 0));

// ── The page's sections, in one pill ─────────────────────────────────────────
export const FeeTabs = <T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: T; label: string }[];
  active: T;
  onChange: (key: T) => void;
}) => (
  <View style={s.tabs}>
    {tabs.map(t => {
      const on = t.key === active;
      return (
        <TouchableOpacity
          key={t.key}
          style={[s.tab, on && s.tabOn]}
          activeOpacity={0.8}
          onPress={() => onChange(t.key)}
          accessibilityRole="tab"
          accessibilityState={{ selected: on }}
        >
          <Text
            style={[s.tabText, on && s.tabTextOn]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {t.label}
          </Text>
        </TouchableOpacity>
      );
    })}
  </View>
);

// ── Cards ────────────────────────────────────────────────────────────────────
//  [▣] Fee structure                                     Details
//      Academic fee · 2026-27
export const FeeCard = ({
  icon,
  title,
  sub,
  action,
  onAction,
  children,
}: {
  icon: string;
  title: string;
  sub?: string | null;
  action?: string;
  onAction?: () => void;
  children?: React.ReactNode;
}) => (
  <View style={s.card}>
    <View style={s.head}>
      <View style={s.headIcon}>
        <VectorIcon iconSet="Ionicons" iconName={icon} size={17} color={SITE.teal700} />
      </View>
      <View style={s.headBody}>
        <Text style={s.headTitle} numberOfLines={2}>
          {title}
        </Text>
        {!!sub && <Text style={s.headSub}>{sub}</Text>}
      </View>
      {!!action && (
        <TouchableOpacity onPress={onAction} hitSlop={10} activeOpacity={0.6} accessibilityRole="button">
          <Text style={s.headAction}>{action}</Text>
        </TouchableOpacity>
      )}
    </View>
    {children}
  </View>
);

export interface FeeTile {
  label: string;
  value: string;
  note?: string | null;
  tone?: 'teal' | 'rose';
  onPress?: () => void;
}

/** Two figures to a row, each on its own tint; one that opens something has an arrow. */
export const FeeTiles = ({ items }: { items: FeeTile[] }) => (
  <View style={s.tiles}>
    {items.map(it => {
      const ink = it.tone === 'rose' ? ROSE : it.tone === 'teal' ? SITE.teal700 : SITE.ink;
      const fill = it.tone === 'rose' ? ROSE_FILL : it.tone === 'teal' ? SITE.teal50 : QUIET_FILL;
      return (
        <TouchableOpacity
          key={it.label}
          style={[s.tile, { backgroundColor: fill }]}
          activeOpacity={0.7}
          disabled={!it.onPress}
          onPress={it.onPress}
        >
          <View style={s.tileTop}>
            <Text style={s.tileLabel} numberOfLines={1}>
              {it.label}
            </Text>
            {!!it.onPress && <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={13} color={SITE.muted} />}
          </View>
          <Text style={[s.tileValue, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {it.value}
          </Text>
          {!!it.note && (
            <Text style={s.tileNote} numberOfLines={2}>
              {whole(it.note)}
            </Text>
          )}
        </TouchableOpacity>
      );
    })}
  </View>
);

export const FeeBar = ({ pct, thin }: { pct: number; thin?: boolean }) => (
  <View style={[s.bar, thin && s.barThin]}>
    <View style={[s.barFill, { width: `${clamp(pct)}%` }]} />
  </View>
);

/**
 * The card a page opens on: what is left, large, over how far the paying has
 * come, then the figures beside it. `onPress` is on the sum itself.
 */
export const FeeHero = ({
  kicker,
  value,
  caption,
  late,
  pct,
  barLeft,
  tiles,
  onPress,
  children,
}: {
  kicker: string;
  value: string;
  caption: string;
  late?: boolean;
  /** Without it there is no bar. */
  pct?: number;
  barLeft?: string;
  tiles: FeeTile[];
  onPress?: () => void;
  children?: React.ReactNode;
}) => (
  <View style={s.card}>
    <TouchableOpacity activeOpacity={0.7} disabled={!onPress} onPress={onPress}>
      <View style={s.kickerRow}>
        <Text style={s.kicker} numberOfLines={1}>
          {kicker.toUpperCase()}
        </Text>
        {!!onPress && <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={15} color={SITE.hint} />}
      </View>
      <Text style={[s.sum, late && s.late]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
        {value}
      </Text>
      <Text style={s.caption}>{caption}</Text>
    </TouchableOpacity>
    {pct !== undefined && (
      <View style={s.heroBar}>
        <FeeBar pct={pct} />
        <View style={s.barLine}>
          <Text style={s.barLeft}>{barLeft}</Text>
          <Text style={s.barPct}>{Math.round(pct)}% cleared</Text>
        </View>
      </View>
    )}
    <FeeTiles items={tiles} />
    {children}
  </View>
);

/** One fee and how much of it is paid; pressing it opens that fee. */
export const FeeShare = ({
  label,
  pct,
  value,
  meta,
  onPress,
  isLast,
}: {
  label: string;
  pct: number;
  value: string;
  meta: string;
  onPress: () => void;
  isLast: boolean;
}) => (
  <TouchableOpacity style={[s.share, !isLast && s.line]} activeOpacity={0.6} onPress={onPress}>
    <View style={s.shareBody}>
      <View style={s.shareTop}>
        <Text style={s.shareLabel}>{label}</Text>
        <Text style={s.sharePct}>{pct}%</Text>
      </View>
      <FeeBar pct={pct} thin />
      <View style={s.shareTop}>
        <Text style={s.shareMeta}>{value}</Text>
        <Text style={s.shareMeta}>{meta}</Text>
      </View>
    </View>
    <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={14} color={SITE.hint} />
  </TouchableOpacity>
);

export const FeeNote = ({ children }: { children: React.ReactNode }) => <Text style={s.note}>{children}</Text>;

// ── Loading ──────────────────────────────────────────────────────────────────
// The page as it will be: the sum with its bar and figures, then a card of rows.
export const FeesSkeleton = () => (
  <View style={s.page}>
    <View style={s.card}>
      <Skeleton width={140} height={11} />
      <Skeleton width={170} height={34} style={s.skSum} />
      <Skeleton width={120} height={12} />
      <Skeleton width="100%" height={8} radius={4} style={s.skBar} />
      <View style={s.tiles}>
        {[0, 1].map(i => (
          <View key={i} style={[s.tile, s.skTile]}>
            <Skeleton width={56} height={11} />
            <Skeleton width={84} height={18} />
            <Skeleton width="80%" height={11} />
          </View>
        ))}
      </View>
    </View>
    <View style={s.card}>
      <View style={s.head}>
        <Skeleton width={34} height={34} radius={12} />
        <View style={s.skLines}>
          <Skeleton width={110} height={14} />
          <Skeleton width={160} height={11} />
        </View>
      </View>
      {[0, 1, 2, 3].map(i => (
        <View key={i} style={[s.skRow, i < 3 && s.line]}>
          <Skeleton width={130} height={13} />
          <Skeleton width={64} height={13} />
        </View>
      ))}
    </View>
  </View>
);

const s = StyleSheet.create({
  page: { paddingHorizontal: 16, gap: 14 },
  line: { borderBottomWidth: 1, borderBottomColor: ROW_LINE },
  late: { color: ROSE },

  // The sections, in a pill as the sign-in fields are
  tabs: {
    flexDirection: 'row',
    height: 46,
    marginHorizontal: 16,
    marginVertical: 14,
    padding: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, borderRadius: 999 },
  tabOn: { backgroundColor: SITE.teal },
  tabText: { fontSize: 13, fontWeight: '600', color: SITE.muted },
  tabTextOn: { color: SITE.white },

  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 6 },
  headIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  headBody: { flex: 1, gap: 1 },
  headTitle: { fontFamily: FONT_HEADING, fontSize: 16, fontWeight: '700', letterSpacing: -0.3, color: SITE.ink },
  headSub: { fontSize: 12, lineHeight: 16, color: SITE.muted },
  headAction: { fontSize: 13, fontWeight: '600', color: SITE.teal700 },

  // The sum the page opens on
  kickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  kicker: { flex: 1, fontSize: 11, fontWeight: '600', letterSpacing: 0.8, color: SITE.muted },
  sum: {
    marginTop: 4,
    fontFamily: FONT_HEADING,
    fontSize: 36,
    lineHeight: 44,
    fontWeight: '800',
    letterSpacing: -1.1,
    color: SITE.teal,
  },
  caption: { fontSize: 13, color: SITE.muted },
  heroBar: { marginTop: 14, gap: 7 },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: SITE.teal100 },
  barThin: { height: 6 },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: SITE.teal },
  barLine: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  barLeft: { flexShrink: 1, fontSize: 12.5, fontWeight: '600', color: SITE.ink },
  barPct: { fontSize: 12.5, fontWeight: '600', color: SITE.teal700 },

  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  tile: { flexGrow: 1, flexBasis: '45%', gap: 2, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14 },
  tileTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  tileLabel: { flex: 1, fontSize: 12, color: SITE.muted },
  tileValue: { fontFamily: FONT_HEADING, fontSize: 18, lineHeight: 24, fontWeight: '800', letterSpacing: -0.4 },
  tileNote: { fontSize: 11.5, lineHeight: 15, color: SITE.muted },

  // Paid, by fee
  share: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  shareBody: { flex: 1, gap: 7 },
  shareTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  shareLabel: { fontSize: 14, fontWeight: '500', color: SITE.ink },
  sharePct: { fontSize: 14, fontWeight: '700', color: SITE.teal700 },
  shareMeta: { fontSize: 12, color: SITE.muted },

  note: { fontSize: 13, lineHeight: 19, color: SITE.muted, paddingTop: 8, paddingBottom: 4 },

  // Loading
  skSum: { marginTop: 10, marginBottom: 8 },
  skBar: { marginTop: 16 },
  skTile: { backgroundColor: QUIET_FILL, gap: 7 },
  skLines: { gap: 6 },
  skRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14 },
});
