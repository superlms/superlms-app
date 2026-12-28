import React, { useEffect, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthGlows } from '../screens/auth/authLook';

/**
 * The strip under the status bar, in the colour of the page on screen (user's
 * ask of 2026-12-28). The app's root paints it white, as the top bars are; a
 * page whose own top is not plain white says what it is with useStatusStrip,
 * and StatusStrip — once at the root, in App.tsx — draws that there while the
 * page is on screen.
 *
 * `glow` is the height of a page in the website's look (SitePage): the strip
 * then draws the top of that page's own glow, so the two are one surface.
 */
type Strip = { color?: string; glow?: number };

let current: (Strip & { owner: object }) | null = null;
const listeners = new Set<() => void>();

const set = (next: typeof current) => {
  current = next;
  listeners.forEach(listener => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const get = () => current;

export const useStatusStrip = ({ color, glow }: Strip) => {
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused || (!color && !glow)) return;
    const owner = {};
    set({ color, glow, owner });
    // The next page may have said its own by then.
    return () => {
      if (current?.owner === owner) set(null);
    };
  }, [focused, color, glow]);
};

export const StatusStrip = () => {
  const { top } = useSafeAreaInsets();
  const strip = useSyncExternalStore(subscribe, get);
  if (!strip || top <= 0) return null;
  return (
    <View pointerEvents="none" style={[s.strip, { height: top }, !!strip.color && { backgroundColor: strip.color }]}>
      {!!strip.glow && (
        <View style={[s.glow, { height: top + strip.glow }]}>
          <AuthGlows />
        </View>
      )}
    </View>
  );
};

const s = StyleSheet.create({
  strip: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden', backgroundColor: '#ffffff' },
  glow: { position: 'absolute', top: 0, left: 0, right: 0 },
});
