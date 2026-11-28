import React, { createContext, useContext } from 'react';
import { StyleSheet, View } from 'react-native';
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

const SiteLookContext = createContext(false);

/** Whether the piece is drawn on a page in the website's look. */
export const useSiteLook = () => useContext(SiteLookContext);

/** A page in the website's look: white with the soft glow behind everything. */
export const SitePage = ({ children }: { children: React.ReactNode }) => (
  <SiteLookContext.Provider value>
    <View style={site.page}>
      <AuthGlows />
      {children}
    </View>
  </SiteLookContext.Provider>
);

/** The website's overrides for the shared pieces (docUi, menuUi) and pages. */
export const site = StyleSheet.create({
  page: { flex: 1, backgroundColor: SITE.white, overflow: 'hidden' },

  // docUi
  introTitle: { fontFamily: FONT_HEADING, fontWeight: '800', letterSpacing: -0.5, color: SITE.ink },
  introSub: { color: SITE.muted },
  introMeta: { color: SITE.hint },
  sectionTitle: { fontFamily: FONT_HEADING, fontWeight: '700', letterSpacing: -0.3, color: SITE.ink },
  bodyText: { color: SITE.text },
  list: {
    backgroundColor: SITE.white,
    borderColor: SITE.edge,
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
