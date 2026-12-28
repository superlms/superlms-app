import React, { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FONT_HEADING } from '../../utils/appFont';
import { LOW_INK, RING, Ring, Tag } from '../home/homeLook';
import { SITE } from '../more/siteLook';

/**
 * What the student's, teacher's and admin's Analytics add to the dashboards'
 * look (homeLook): the row of tabs, the figure a tab opens with, and small
 * lines and tiles. No line graphs here — everything over time is in columns.
 */

const CARD = {
  borderRadius: 20,
  borderWidth: 1,
  borderColor: SITE.edge,
  backgroundColor: SITE.white,
  boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
};

// ── Tabs ─────────────────────────────────────────────────────────────────────
export const AnalyticsTabs = <T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: T; label: string }[];
  active: T;
  onChange: (key: T) => void;
}) => {
  const strip = useRef<ScrollView>(null);
  const lefts = useRef<Record<string, number>>({});
  // The open tab comes into view, with a little of the one before it.
  useEffect(() => {
    const left = lefts.current[active];
    if (left != null) strip.current?.scrollTo({ x: Math.max(0, left - 70), animated: true });
  }, [active]);
  return (
    <ScrollView
      ref={strip}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={s.strip}
      contentContainerStyle={s.tabs}
    >
      {tabs.map(t => {
        const on = t.key === active;
        return (
          <TouchableOpacity
            key={t.key}
            activeOpacity={0.75}
            onPress={() => onChange(t.key)}
            onLayout={e => {
              lefts.current[t.key] = e.nativeEvent.layout.x;
            }}
            style={[s.tab, on && s.tabOn]}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
          >
            <Text style={[s.tabText, on && s.tabTextOn]}>{t.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

// ── The figure a tab opens with ──────────────────────────────────────────────
/** `ring` (0–100) draws the figure inside a ring; without it, it stands alone. */
export const HeroCard = ({
  kicker,
  value,
  ring,
  low,
  band,
  caption,
  stats,
}: {
  kicker: string;
  value: string;
  ring?: number | null;
  low?: boolean;
  band?: string | null;
  caption?: string | null;
  stats?: { label: string; value: string; low?: boolean }[];
}) => (
  <View style={s.hero}>
    <View style={s.heroRow}>
      {ring != null && (
        <Ring arcs={[{ key: 'value', color: low ? RING.bad : SITE.teal, share: ring / 100 }]} center={value} low={low} size={104} />
      )}
      <View style={s.heroBody}>
        <Text style={s.kicker}>{kicker}</Text>
        {ring == null && (
          <Text style={[s.big, low && s.low]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            {value}
          </Text>
        )}
        {!!band && (
          <View style={s.band}>
            <Tag text={band} tone={low ? 'red' : 'teal'} />
          </View>
        )}
        {!!caption && <Text style={s.caption}>{caption}</Text>}
      </View>
    </View>
    {!!stats && stats.length > 0 && (
      <View style={s.stats}>
        {stats.map(it => (
          <View key={it.label} style={s.stat}>
            <Text style={[s.statValue, it.low && s.low]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {it.value}
            </Text>
            <Text style={s.statLabel} numberOfLines={2}>
              {it.label}
            </Text>
          </View>
        ))}
      </View>
    )}
  </View>
);

// ── Small pieces ─────────────────────────────────────────────────────────────
/** A line in a card with nothing to list. */
export const Note = ({ children }: { children: React.ReactNode }) => <Text style={s.note}>{children}</Text>;

/** Figures with room for money, two in a row, each on its own soft tile. */
export const StatTiles = ({
  items,
}: {
  items: { label: string; value: string; sub?: string | null; low?: boolean }[];
}) => (
  <View style={s.tiles}>
    {items.map(it => (
      <View key={it.label} style={s.tile}>
        <Text style={s.tileLabel} numberOfLines={1}>
          {it.label}
        </Text>
        <Text style={[s.tileValue, it.low && s.low]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {it.value}
        </Text>
        {!!it.sub && (
          <Text style={s.tileSub} numberOfLines={2}>
            {it.sub}
          </Text>
        )}
      </View>
    ))}
  </View>
);

const s = StyleSheet.create({
  low: { color: LOW_INK },

  strip: { flexGrow: 0, flexShrink: 0 },
  tabs: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 2, gap: 8 },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
  },
  tabOn: { borderColor: SITE.teal, backgroundColor: SITE.teal },
  tabText: { fontSize: 13.5, fontWeight: '600', color: SITE.muted },
  tabTextOn: { color: SITE.white },

  hero: { ...CARD, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingBottom: 8 },
  heroBody: { flex: 1 },
  kicker: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: SITE.muted },
  big: {
    marginTop: 4,
    fontFamily: FONT_HEADING,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '800',
    letterSpacing: -1,
    color: SITE.ink,
  },
  band: { flexDirection: 'row', marginTop: 7 },
  caption: { marginTop: 7, fontSize: 13, lineHeight: 19, color: SITE.text },

  stats: { flexDirection: 'row', gap: 8, paddingTop: 8, paddingBottom: 8 },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 10, paddingHorizontal: 6, borderRadius: 14, backgroundColor: '#f4f7f6' },
  statValue: { fontFamily: FONT_HEADING, fontSize: 18, lineHeight: 24, fontWeight: '800', letterSpacing: -0.4, color: SITE.ink },
  statLabel: { fontSize: 11.5, lineHeight: 15, textAlign: 'center', color: SITE.muted },

  note: { paddingVertical: 10, fontSize: 13, lineHeight: 19, color: SITE.muted },

  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4, paddingBottom: 8 },
  tile: { flexGrow: 1, flexBasis: '46%', padding: 12, borderRadius: 14, backgroundColor: '#f4f7f6' },
  tileLabel: { fontSize: 12, color: SITE.muted },
  tileValue: {
    marginTop: 3,
    fontFamily: FONT_HEADING,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: SITE.ink,
  },
  tileSub: { marginTop: 2, fontSize: 11.5, lineHeight: 16, color: SITE.muted },
});
