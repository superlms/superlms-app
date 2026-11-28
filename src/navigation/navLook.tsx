import React from 'react';
import { StyleSheet } from 'react-native';
import VectorIcon from '../components/VectorIcon';

/**
 * The sidebar and the bottom bar in the superlms.in website's colours (as the
 * sign-in screens and the popups are): ink text, quiet grey-green icons, the
 * website's teal for the page in use — on a pale teal pill — hairlines a
 * shade of the site's border, and its rose for Log out.
 */
export const NAV = {
  ink: '#0c2620',
  muted: '#6b7c76',
  teal: '#0d9488',
  teal700: '#0f766e',
  // The pill behind the page in use.
  activeBg: 'rgba(13,148,136,0.10)',
  // Between the sidebar's rows.
  line: '#edf2f0',
  // Above the bottom bar.
  edge: '#e5eae8',
  rose: '#f0506e',
  white: '#ffffff',
};

// ── The bottom bar ─────────────────────────────────────────────────────────────
// White with a hairline above; the tab in use has its filled icon and its label
// in teal (no pill behind it — user's ask of 2026-11-28), the rest are outlined
// and grey-green.
export const TAB_BAR_OPTIONS = {
  tabBarStyle: {
    backgroundColor: NAV.white,
    borderTopColor: NAV.edge,
    borderTopWidth: 1,
    height: 70,
    paddingTop: 6,
  },
  tabBarItemStyle: { alignItems: 'center' as const, justifyContent: 'center' as const },
  tabBarActiveTintColor: NAV.teal700,
  tabBarInactiveTintColor: NAV.muted,
  tabBarLabelStyle: { fontSize: 11, fontWeight: '600' as const, marginTop: 2, letterSpacing: -0.1 },
};

export const TabIcon = ({ name, focused }: { name: string; focused: boolean }) => (
  <VectorIcon iconSet="Ionicons" iconName={name} size={22} color={focused ? NAV.teal700 : NAV.muted} />
);

// ── The sidebar's rows ─────────────────────────────────────────────────────────
// One row: icon and name; the page in use on the pale teal pill, in teal.
export const navRow = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginHorizontal: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
  },
  itemActive: { backgroundColor: NAV.activeBg },
  divider: { height: 1, backgroundColor: NAV.line, marginHorizontal: 20 },
  text: { fontSize: 15, color: NAV.ink },
  textActive: { color: NAV.teal700, fontWeight: '600' },
  logoutText: { fontSize: 15, fontWeight: '500', color: NAV.rose },
});

/** The colour of a row's icon. */
export const navIconColor = (active: boolean) => (active ? NAV.teal700 : NAV.muted);

