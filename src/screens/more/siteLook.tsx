import React, { createContext, useContext, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
  introTitle: { fontSize: 17, lineHeight: 23, color: SITE.ink },
  introSub: { fontSize: 13, lineHeight: 19, color: SITE.muted },
  introMeta: { color: SITE.muted },
  sectionTitle: {
    marginBottom: 6,
    fontFamily: FONT_HEADING,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  bodyText: { fontSize: 14, lineHeight: 22, color: SITE.text },
  // The parts of a page, a line between them
  parts: { paddingHorizontal: 20, paddingBottom: 32 },
  part: { paddingVertical: 16 },
  partLine: { borderTopWidth: 1, borderTopColor: SITE.edge },
  // Loading, over the page's own glow, at the heights of the lines above
  clear: { backgroundColor: 'transparent' },
  skSectionTitle: { height: 20, marginBottom: 6 },
  skBodyLine: { height: 22 },
  skIntroTitle: { height: 23 },
  // Could not be loaded
  errorText: { color: SITE.muted },
  retry: { marginTop: 4, paddingHorizontal: 24, paddingVertical: 11, borderRadius: 999, backgroundColor: SITE.teal },
  retryText: { marginTop: 0, fontWeight: '700', color: SITE.white },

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
