import React, { useEffect, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

/**
 * The whole app goes soft behind an open popup, as the web panels' pages do
 * (user's ask of 2026-12-28). A popup is a window of its own, so it is the app
 * under it that is blurred: each popup says when it is open (usePopBlur), and
 * BlurUnder, once round the app in App.tsx, blurs while any is.
 *
 * React Native's own `filter`, so no native module: Android 12 onwards. An
 * older phone, which cannot blur, shows the popup's shade alone.
 */
let open = 0;
const listeners = new Set<() => void>();

const change = (by: number) => {
  open += by;
  listeners.forEach(listener => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const isOpen = () => open > 0;

/** In a popup: the app behind is blurred while `visible`. */
export const usePopBlur = (visible: boolean) => {
  useEffect(() => {
    if (!visible) return;
    change(1);
    // Closed, or gone with its screen while still open.
    return () => change(-1);
  }, [visible]);
};

export const BlurUnder = ({ children }: { children: React.ReactNode }) => {
  const blurred = useSyncExternalStore(subscribe, isOpen);
  return (
    <View style={[s.fill, blurred && s.blur]} collapsable={false}>
      {children}
    </View>
  );
};

const s = StyleSheet.create({
  fill: { flex: 1 },
  blur: { filter: [{ blur: 6 }] },
});
