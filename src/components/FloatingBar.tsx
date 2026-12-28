// The bottom bar of the student, teacher and admin panels, floating over the
// page (user's ask of 2026-12-28) in the sign-in screens' look: a white pill
// with the teal hairline and soft shadow of their round back button. Its
// colours are in navigation/navLook.
//
// Pages scroll on under the bar, so nothing may end behind it. Two ways:
//   - a page that only scrolls puts <BarSpace /> last in what it scrolls;
//   - any other page of a tab (a form with its Save button at the bottom) is
//     wrapped by aboveBar(), which ends the page above the bar.
// Both are nothing outside the tabs, where the same pages also open.
import React, { useContext, useEffect, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import {
  BottomTabBar,
  BottomTabBarHeightContext,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { theme } from '../utils/theme';

/** The bar's own height, and the gap it keeps from the bottom of the page. */
export const BAR_HEIGHT = 64;
const BAR_GAP = 12;

/** What the bar covers at the bottom of the page: 0 where there is no bar. */
export const useBarSpace = () =>
  useContext(BottomTabBarHeightContext) === undefined ? 0 : BAR_HEIGHT + BAR_GAP;

/** The last thing in a page's scroll, so its end comes up clear of the bar. */
export const BarSpace = () => {
  const height = useBarSpace();
  return height ? <View style={{ height }} /> : null;
};

const AboveBar = ({ children }: { children: React.ReactNode }) => {
  const space = useBarSpace();
  return (
    <View style={[s.fill, { backgroundColor: theme.colors.card, paddingBottom: space ? space + 8 : 0 }]}>
      {children}
    </View>
  );
};

/** A stack's screenLayout: every page ends above the bar, but those in `under`. */
export const aboveBar =
  (under: string[]) =>
  ({ route, children }: { route: { name: string }; children: React.ReactElement }) =>
    under.includes(route.name) ? children : <AboveBar>{children}</AboveBar>;

const FloatingBar = (props: BottomTabBarProps) => {
  // Away while typing: it would sit on the fields above the keyboard.
  const [typing, setTyping] = useState(Keyboard.isVisible());
  useEffect(() => {
    const subs = [
      Keyboard.addListener('keyboardDidShow', () => setTyping(true)),
      Keyboard.addListener('keyboardDidHide', () => setTyping(false)),
    ];
    return () => subs.forEach(sub => sub.remove());
  }, []);

  if (typing) return null;

  return (
    <View style={s.float} pointerEvents="box-none">
      <View style={s.width}>
        <BottomTabBar {...props} />
      </View>
    </View>
  );
};

/** The navigators' `tabBar`. */
export const floatingBar = (props: BottomTabBarProps) => <FloatingBar {...props} />;

const s = StyleSheet.create({
  fill: { flex: 1 },
  float: { position: 'absolute', left: 16, right: 16, bottom: BAR_GAP, alignItems: 'center' },
  // A tablet's bar does not stretch the whole way across.
  width: { width: '100%', maxWidth: 520 },
});
