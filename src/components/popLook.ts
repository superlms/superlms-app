import { FONT_HEADING } from '../utils/appFont';

/**
 * One simple look for every popup of the app (user's ask of 2026-12-28), as the
 * web panels' are (partials/popup-look there), a size smaller for the phone: a
 * plain white card — the title, its line under it, both from the left — then
 * Cancel and the action as two equal pills: white with a hairline edge, the
 * website's teal, or rose for a delete. No coloured stage, no icon.
 *
 * Spread these into a popup's own StyleSheet.
 */
export const POP_COLORS = {
  ink: '#0c2620',
  muted: '#6b7c76',
  edge: '#e5eae8',
  line: '#edf2f0',
  rose: '#f0506e',
  teal: '#0d9488',
  teal700: '#0f766e',
  white: '#ffffff',
};
const C = POP_COLORS;

export const POP = {
  // The shade over the page, the card in its middle: narrow, so a question's
  // card is nearly square rather than a wide strip (user's ask).
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12,38,32,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 252,
    padding: 22,
    borderRadius: 20,
    backgroundColor: C.white,
    boxShadow: '0 24px 56px -24px rgba(12,38,32,0.45)',
  },
  title: {
    fontFamily: FONT_HEADING,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: C.ink,
  },
  message: { marginTop: 8, fontSize: 13.5, lineHeight: 20, color: C.muted },

  // The buttons, side by side (Cancel first) or one under another.
  actions: { flexDirection: 'row', gap: 8, marginTop: 24 },
  btn: {
    height: 40,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghost: { backgroundColor: C.white, borderColor: C.edge },
  primary: { backgroundColor: C.teal },
  danger: { backgroundColor: C.rose },
  btnText: { fontSize: 14, fontWeight: '500', letterSpacing: -0.1, color: C.white },
  btnTextGhost: { fontSize: 14, fontWeight: '500', letterSpacing: -0.1, color: C.ink },
} as const;
