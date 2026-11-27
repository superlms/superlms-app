// The superlms.in website's fonts, everywhere in the app (user's ask of
// 2026-11-27): Geist for all text, Plus Jakarta Sans for headings.
//
// The font files are bundled natively (android/app/src/main/res/font, one
// family each, registered by MainApplication), so every fontWeight picks the
// right face. They exist on Android only; elsewhere the system font stays.
//
// Rather than touch every screen, installAppFont() gives every <Text> and
// <TextInput> Geist as its FIRST style: whatever a screen sets itself — an
// icon font, a heading's Plus Jakarta Sans — still wins, because it comes later.
// It does this where React creates the elements (the JSX runtime every
// compiled file calls, and React.createElement), so screens and libraries
// alike are covered.
import { Platform, Text, TextInput } from 'react-native';

const ANDROID = Platform.OS === 'android';

/** Text font: Geist (website body). */
export const FONT_TEXT: string | undefined = ANDROID ? 'Geist' : undefined;
/** Heading font: Plus Jakarta Sans (website h1–h3, 600–800 only). */
export const FONT_HEADING: string | undefined = ANDROID ? 'Plus Jakarta Sans' : undefined;

const BASE = FONT_TEXT ? { fontFamily: FONT_TEXT } : null;

let installed = false;

export const installAppFont = () => {
  if (installed || !BASE) return;
  installed = true;

  const targets = new Set<any>([Text, TextInput]);

  const wrap = (mod: any, key: string) => {
    const original = mod?.[key];
    if (typeof original !== 'function') return;
    mod[key] = function (type: any, props: any, ...rest: any[]) {
      if (props && targets.has(type)) {
        props = { ...props, style: props.style ? [BASE, props.style] : BASE };
      }
      return original(type, props, ...rest);
    };
  };

  try {
    const runtime = require('react/jsx-runtime');
    wrap(runtime, 'jsx');
    wrap(runtime, 'jsxs');
  } catch {}
  try {
    wrap(require('react/jsx-dev-runtime'), 'jsxDEV');
  } catch {}
  try {
    wrap(require('react'), 'createElement');
  } catch {}
};
