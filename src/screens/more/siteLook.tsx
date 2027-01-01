import React, { createContext, useContext, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import VectorIcon from '../../components/VectorIcon';
import { useStatusStrip } from '../../components/statusStrip';
import { AUTH, AuthGlows } from '../auth/authLook';
import { FONT_HEADING } from '../../utils/appFont';

/**
 * The superlms.in website's look for the app's own pages — Profile (student,
 * teacher) and More with every page under it (user's ask of 2026-11-28), as
 * the sign-in screens have it: a white page with the website's light teal and
 * olive glow, headings in the website's heavy display face, ink text with a
 * grey-green second colour, teal accents, soft rounded lists.
 *
 * A page opts in by drawing itself in <SitePage>; the shared pieces in docUi
 * and menuUi then take these styles. Every other screen that uses those pieces
 * keeps its own look.
 */

export const SITE = {
  ...AUTH,
  // A hairline, as the website's cards and rules are.
  edge: '#e5eae8',
};

/** The edge of every card: barely a line, the soft shadow does the rest (user's ask of 2027-01-01). */
export const CARD_EDGE = { borderWidth: StyleSheet.hairlineWidth, borderColor: '#edf2f0' };

const SiteLookContext = createContext(false);

/** Whether the piece is drawn on a page in the website's look. */
export const useSiteLook = () => useContext(SiteLookContext);

/**
 * A page in the website's look: white with the soft glow behind everything. The
 * glow starts at the top of the phone: its first part is drawn under the status
 * bar (components/statusStrip), the page carries on from there.
 */
export const SitePage = ({ children }: { children: React.ReactNode }) => {
  const { top } = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  useStatusStrip({ glow: height });
  return (
    <SiteLookContext.Provider value>
      <View style={site.page} onLayout={e => setHeight(e.nativeEvent.layout.height)}>
        <View pointerEvents="none" style={[site.glow, { top: -top }]}>
          <AuthGlows />
        </View>
        {children}
      </View>
    </SiteLookContext.Provider>
  );
};

/** The website's overrides for the shared pieces (docUi, menuUi) and pages. */
export const site = StyleSheet.create({
  page: { flex: 1, backgroundColor: SITE.white, overflow: 'hidden' },

  glow: { position: 'absolute', left: 0, right: 0, bottom: 0 },

  // docUi
  introTitle: { fontFamily: FONT_HEADING, fontWeight: '800', letterSpacing: -0.5, color: SITE.ink },
  introSub: { color: SITE.muted },
  introMeta: { color: SITE.hint },
  sectionTitle: { fontFamily: FONT_HEADING, fontWeight: '700', letterSpacing: -0.3, color: SITE.ink },
  bodyText: { color: SITE.text },
  list: {
    backgroundColor: SITE.white,
    ...CARD_EDGE,
    borderRadius: 18,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 12px 26px -20px rgba(12,38,32,0.30)',
  },
  rowBorder: { borderBottomColor: SITE.edge },
  rowTitle: { color: SITE.ink },
  rowSub: { color: SITE.muted },
  avatar: { backgroundColor: SITE.teal50 },
  avatarInitial: { color: SITE.teal700 },
  noDataTitle: { color: SITE.ink },
  noDataSub: { color: SITE.muted },
  heroName: { fontFamily: FONT_HEADING, fontWeight: '800', letterSpacing: -0.4, color: SITE.ink },
  heroLine: { color: SITE.muted },
  heroLink: { color: SITE.teal700 },
  rule: { backgroundColor: SITE.edge },
  footnote: { color: SITE.hint },

  // menuUi: the icon on a pale teal disc
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  menuTitle: { color: SITE.ink, fontWeight: '600' },
  menuDescription: { color: SITE.muted },
  menuDivider: { borderBottomColor: '#edf2f0' },
});

// ══ Bolder pieces for Profile and More (user's ask of 2026-11-28: "a strong
// look, same website colours") ══════════════════════════════════════════════

/**
 * The hero: a rounded card in the website's teal gradient with two soft rings
 * of light in its corners and a teal glow under it. White text goes on it.
 */
export const SiteHero = ({ children, style }: { children: React.ReactNode; style?: any }) => (
  <View style={hero.shadow}>
    <LinearGradient
      colors={['#0f766e', '#0d9488', '#22a497']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[hero.card, style]}
    >
      <View pointerEvents="none" style={hero.ringTop} />
      <View pointerEvents="none" style={hero.ringBottom} />
      {children}
    </LinearGradient>
  </View>
);

/** A pill of white text on the hero. */
export const HeroChip = ({ icon, text }: { icon?: string; text: string }) => (
  <View style={hero.chip}>
    {!!icon && <VectorIcon iconSet="Ionicons" iconName={icon} size={13} color={SITE.white} />}
    <Text style={hero.chipText} numberOfLines={1}>
      {text}
    </Text>
  </View>
);

/** Two or three facts side by side, each in its own white card. */
export const SiteStats = ({ items }: { items: { icon: string; label: string; value: string }[] }) =>
  items.length ? (
    <View style={parts.stats}>
      {items.map(it => (
        <View key={it.label} style={[parts.card, parts.stat]}>
          <View style={parts.statIcon}>
            <VectorIcon iconSet="Ionicons" iconName={it.icon} size={17} color={SITE.teal700} />
          </View>
          <Text style={parts.statValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {it.value}
          </Text>
          <Text style={parts.statLabel} numberOfLines={1}>
            {it.label}
          </Text>
        </View>
      ))}
    </View>
  ) : null;

/** A section in its own white card: an icon on a teal square and its name on top. */
export const SiteCard = ({
  icon,
  title,
  children,
}: {
  icon: string;
  title: string;
  children: React.ReactNode;
}) => (
  <View style={[parts.card, parts.section]}>
    <View style={parts.sectionHead}>
      <View style={parts.sectionIcon}>
        <VectorIcon iconSet="Ionicons" iconName={icon} size={17} color={SITE.teal700} />
      </View>
      <Text style={parts.sectionTitle}>{title}</Text>
    </View>
    {children}
  </View>
);

/** One fact in a SiteCard: its name small and grey, the value under it in ink. */
export const SiteField = ({ label, value, last }: { label: string; value: string; last?: boolean }) => (
  <View style={[parts.field, !last && parts.fieldLine]}>
    <Text style={parts.fieldLabel}>{label}</Text>
    <Text style={parts.fieldValue}>{value}</Text>
  </View>
);

/** A small heading above a group (More's tiles). */
export const SiteLabel = ({ children }: { children: string }) => (
  <Text style={parts.label}>{children}</Text>
);

// Icon tints, in the website's colours, taken in turn by More's tiles.
export const SITE_TINTS = [
  { bg: '#e3f5f1', fg: '#0f766e' },
  { bg: '#eef5e1', fg: '#5b7a1e' },
  { bg: '#e6f2f6', fg: '#0e6f86' },
  { bg: '#f1f3f2', fg: '#0c2620' },
];

/** A More tile: a white card with the icon on a tinted square, the name and a line. */
export const SiteTile = ({
  icon,
  title,
  description,
  tint,
  width,
  onPress,
}: {
  icon: string;
  title: string;
  description?: string;
  tint: { bg: string; fg: string };
  width: number;
  onPress: () => void;
}) => (
  <TouchableOpacity activeOpacity={0.75} onPress={onPress} style={[parts.card, parts.tile, { width }]}>
    <View style={parts.tileTop}>
      <View style={[parts.tileIcon, { backgroundColor: tint.bg }]}>
        <VectorIcon iconSet="Ionicons" iconName={icon} size={22} color={tint.fg} />
      </View>
      <View style={parts.tileArrow}>
        <VectorIcon iconSet="Ionicons" iconName="arrow-forward" size={13} color={SITE.muted} />
      </View>
    </View>
    <Text style={parts.tileTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
      {title}
    </Text>
    {!!description && (
      <Text style={parts.tileDesc} numberOfLines={2}>
        {description}
      </Text>
    )}
  </TouchableOpacity>
);

const CARD_SHADOW = '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)';

const hero = StyleSheet.create({
  shadow: { borderRadius: 26, boxShadow: '0 20px 40px -22px rgba(13,148,136,0.75)' },
  card: { borderRadius: 26, padding: 20, overflow: 'hidden' },
  ringTop: {
    position: 'absolute',
    top: -70,
    right: -50,
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 28,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  ringBottom: {
    position: 'absolute',
    bottom: -60,
    left: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '100%',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  chipText: { fontSize: 12, fontWeight: '600', color: SITE.white, flexShrink: 1 },
});

const parts = StyleSheet.create({
  card: {
    backgroundColor: SITE.white,
    borderRadius: 20,
    ...CARD_EDGE,
    boxShadow: CARD_SHADOW,
  },

  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 8 },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
    marginBottom: 8,
  },
  statValue: {
    fontFamily: FONT_HEADING,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: SITE.ink,
    maxWidth: '100%',
  },
  statLabel: { marginTop: 2, fontSize: 11.5, color: SITE.muted },

  section: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 4 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  sectionIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  sectionTitle: {
    fontFamily: FONT_HEADING,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  field: { paddingVertical: 12 },
  fieldLine: { borderBottomWidth: 1, borderBottomColor: '#eef2f0' },
  fieldLabel: { fontSize: 12, color: SITE.muted, marginBottom: 3 },
  fieldValue: { fontSize: 15, fontWeight: '600', color: SITE.ink, lineHeight: 21 },

  label: {
    fontFamily: FONT_HEADING,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
    color: SITE.ink,
    marginTop: 4,
  },

  tile: { padding: 16, minHeight: 148 },
  tileTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 },
  tileIcon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tileArrow: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: SITE.edge,
  },
  tileTitle: { fontSize: 15, fontWeight: '700', color: SITE.ink, letterSpacing: -0.2 },
  tileDesc: { marginTop: 4, fontSize: 12.5, lineHeight: 17, color: SITE.muted },
});
