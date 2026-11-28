// The sign-in screens (Login, its Verify OTP step, and Forgot Password's
// three steps) in the superlms.in website's look — the same one the web
// panels' sign-in pages use (user's asks of 2026-11-27 and 2026-11-28):
//
//   - a white page with a light, smooth teal glow (top right) and olive glow
//     (bottom left) that reaches up under the status bar; the form sits
//     straight on it, no card — top to bottom: the logo, the heading, the
//     line under it (two lines at most), then the fields and buttons;
//   - a round back button at the top left where there is somewhere to go
//     back to, and a link at the bottom centre ("Forgot password?", "Back to
//     login") in teal;
//   - pill fields with their NAME ON THE BORDER: grey while empty, a teal edge
//     while typing, teal edge, name and text once filled, red (with its
//     message under it) while wrong — until typed in again;
//   - the website's teal pill button, rounded code boxes that turn pale teal
//     once filled.
//
// Everything here is plain React Native (no new native module), so it ships
// in an over-the-air update.
import React, { forwardRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardEvent,
  LayoutChangeEvent,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import VectorIcon from '../../components/VectorIcon';
import { FONT_HEADING } from '../../utils/appFont';

// ── The website's colours (public/site/site.css, partials/super-admin-auth-site) ──
export const AUTH = {
  ink: '#0c2620',
  text: '#2b433b',
  muted: '#6b7c76',
  label: '#6b7280',
  hint: '#9ca3af',
  line: '#d6dedb',
  teal: '#0d9488',
  teal700: '#0f766e',
  teal50: '#effaf7',
  teal100: '#d8f3ec',
  olive: '#86a83a',
  red: '#dc2626',
  green: '#16a34a',
  white: '#ffffff',
};

// A colour at alpha a, fading out over four stops — a smooth glow, no band.
const fade = (rgb: string, a: number) => [
  `rgba(${rgb},${a})`,
  `rgba(${rgb},${+(a * 0.55).toFixed(3)})`,
  `rgba(${rgb},${+(a * 0.18).toFixed(3)})`,
  `rgba(${rgb},0)`,
];
const FADE_AT = [0, 0.35, 0.7, 1];

// ── The website's two soft glows, behind everything (also the onboarding) ────
// Light, and each over the whole page so no edge of its box shows.
export const AuthGlows = () => (
  <>
    <LinearGradient
      pointerEvents="none"
      colors={fade('13,148,136', 0.11)}
      locations={FADE_AT}
      start={{ x: 1, y: 0 }}
      end={{ x: 0.1, y: 0.42 }}
      style={s.glow}
    />
    <LinearGradient
      pointerEvents="none"
      colors={fade('134,168,58', 0.09)}
      locations={FADE_AT}
      start={{ x: 0, y: 1 }}
      end={{ x: 0.9, y: 0.6 }}
      style={s.glow}
    />
  </>
);

// ── Page: glows, the back button, the form, the link at the bottom ───────────
// The page reaches up under the status bar (App.tsx leaves the sign-in screens
// unpadded on top), so the glow shows there too; the content keeps clear of it.
//
// The keyboard: edge-to-edge Android does not shrink the window for it, so the
// page does it itself — when the keyboard comes up, the part of the page it
// covers is taken off the bottom of the scroll area, and the form is scrolled
// to its end, so the fields, the button and the link at the bottom sit right
// above the keyboard (the logo and heading go up out of view if there is no
// room).
//
// What it covers: the page ends on the navigation bar (App.tsx keeps the
// bottom inset) and Android reports the keyboard's height above that bar, so
// it covers its whole height — less whatever the window itself shrank by
// (older Android, adjustResize). Positions from measureInWindow are not used:
// on Android they leave out the status bar while the keyboard's are screen
// ones.
export const AuthPage = ({
  children,
  onBack,
  footer,
}: {
  children: React.ReactNode;
  /** The round back button at the top left. */
  onBack?: () => void;
  /** A link at the bottom centre of the page ("Forgot password?", "Back to login"). */
  footer?: React.ReactNode;
}) => {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  // The page's height with the keyboard down, and now.
  const fullHeight = useRef(0);
  const height = useRef(0);
  // The keyboard's height while it is up (0 while down).
  const keyboard = useRef(0);
  // How much of the page the keyboard covers.
  const [keyboardCover, setKeyboardCover] = useState(0);

  const updateCover = () => {
    const shrunk = Math.max(0, fullHeight.current - height.current);
    setKeyboardCover(
      keyboard.current ? Math.max(0, Math.round(keyboard.current - shrunk)) : 0,
    );
  };

  const onPageLayout = (e: LayoutChangeEvent) => {
    height.current = e.nativeEvent.layout.height;
    if (!keyboard.current) {
      fullHeight.current = height.current;
    }
    updateCover();
  };

  useEffect(() => {
    const subs = [
      Keyboard.addListener('keyboardDidShow', (e: KeyboardEvent) => {
        keyboard.current = e.endCoordinates.height;
        updateCover();
      }),
      Keyboard.addListener('keyboardDidHide', () => {
        keyboard.current = 0;
        updateCover();
      }),
    ];
    return () => subs.forEach(sub => sub.remove());
  }, []);

  // Keyboard up: the fields, the button and the link, right above it.
  const showFormEnd = () => {
    if (Keyboard.isVisible()) {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 40);
    }
  };
  useEffect(showFormEnd, [keyboardCover]);

  return (
    <View style={s.page} onLayout={onPageLayout}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent
      />
      <AuthGlows />

      {/* Everything keeps clear of the status bar; only the glow goes under it. */}
      <View
        style={[
          s.flex,
          { paddingTop: insets.top, paddingBottom: keyboardCover },
        ]}
      >
        {/* The back button stays put at the top left — it never scrolls away
            or gets cut. */}
        {onBack ? (
          <View style={s.topRow}>
            <TouchableOpacity
              style={s.back}
              onPress={onBack}
              activeOpacity={0.8}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Back"
            >
              <VectorIcon
                iconSet="Ionicons"
                iconName="chevron-back"
                size={22}
                color={AUTH.teal700}
              />
            </TouchableOpacity>
          </View>
        ) : null}

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[s.scroll, !onBack && s.scrollNoBack]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          // An error showing up under a field while typing, or the logo going
          // away for the keyboard: keep the button in view.
          onContentSizeChange={showFormEnd}
        >
          {/* The form straight on the page: logo, heading, line, fields, buttons. */}
          <View style={s.form}>{children}</View>

          {/* The link, at the bottom centre — right above the keyboard while it is up. */}
          {footer ? <View style={s.footer}>{footer}</View> : null}
        </ScrollView>
      </View>
    </View>
  );
};

// ── A heading whose last word is teal (sign-in screens, onboarding) ──────────
export const AuthTitle = ({
  lead,
  accent,
  size = 30,
  twoLines,
}: {
  lead: string;
  accent: string;
  size?: number;
  /** The teal word(s) on a line of their own (the onboarding slides). */
  twoLines?: boolean;
}) => (
  <Text
    style={[s.title, { fontSize: size, lineHeight: Math.round(size * 1.2) }]}
  >
    {lead ? `${lead}${twoLines ? '\n' : ' '}` : ''}
    <Text style={s.titleAccent}>{accent}</Text>
  </Text>
);

// Whether the keyboard is up.
const useKeyboardUp = () => {
  const [up, setUp] = useState(Keyboard.isVisible());
  useEffect(() => {
    const subs = [
      Keyboard.addListener('keyboardDidShow', () => setUp(true)),
      Keyboard.addListener('keyboardDidHide', () => setUp(false)),
    ];
    return () => subs.forEach(sub => sub.remove());
  }, []);
  return up;
};

// ── Logo, heading with its teal word, the grey line under it ─────────────────
// The logo steps aside while the keyboard is up, so the heading, the fields
// and the button all fit above it.
export const AuthHeading = ({
  lead,
  accent,
  sub,
}: {
  lead: string;
  accent: string;
  sub: React.ReactNode;
}) => {
  const keyboardUp = useKeyboardUp();
  return (
    <View style={s.head}>
      {keyboardUp ? null : (
        <Image source={require('../../assets/logo.png')} style={s.logo} />
      )}
      <AuthTitle lead={lead} accent={accent} />
      <Text
        style={s.sub}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
      >
        {sub}
      </Text>
    </View>
  );
};

// ── Field: pill with its name on the border ───────────────────────────────────
type FieldProps = Omit<TextInputProps, 'style' | 'secureTextEntry'> & {
  label: string;
  /** Red edge, name and text while this field's error stands. */
  invalid?: boolean;
  /** Its message, under the field. */
  error?: string;
  /** A password: hidden, with the eye to show it. */
  secure?: boolean;
};

export const AuthField = forwardRef<TextInput, FieldProps>(
  ({ label, invalid, error, secure, value, onFocus, onBlur, ...rest }, ref) => {
    const [focused, setFocused] = useState(false);
    const [show, setShow] = useState(false);
    const filled = !!value;
    const bad = !!invalid || !!error;

    const edge = bad ? AUTH.red : filled || focused ? AUTH.teal : AUTH.line;
    const nameColour = bad ? AUTH.red : filled ? AUTH.teal700 : AUTH.label;
    const textColour = bad ? AUTH.red : filled ? AUTH.teal : AUTH.ink;

    return (
      <View style={s.fieldWrap}>
        <View style={[s.field, { borderColor: edge }]}>
          <TextInput
            ref={ref}
            {...rest}
            value={value}
            secureTextEntry={secure && !show}
            placeholderTextColor={AUTH.hint}
            selectionColor={AUTH.teal}
            cursorColor={AUTH.teal}
            style={[s.input, { color: textColour }]}
            onFocus={e => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={e => {
              setFocused(false);
              onBlur?.(e);
            }}
          />
          {secure && (
            <TouchableOpacity
              onPress={() => setShow(v => !v)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel={show ? 'Hide password' : 'Show password'}
            >
              <VectorIcon
                iconSet="Ionicons"
                iconName={show ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={filled && !bad ? AUTH.teal700 : AUTH.hint}
              />
            </TouchableOpacity>
          )}
        </View>
        <Text style={[s.fieldName, { color: nameColour }]} numberOfLines={1}>
          {label}
        </Text>
        {!!error && <Text style={s.fieldError}>{error}</Text>}
      </View>
    );
  },
);

// ── A message under the code boxes or the button ─────────────────────────────
export const AuthError = ({
  children,
  center,
}: {
  children?: string;
  center?: boolean;
}) =>
  children ? (
    <Text style={[s.error, center && s.errorCenter]}>{children}</Text>
  ) : null;

// ── The website's teal pill button ───────────────────────────────────────────
export const AuthButton = ({
  title,
  onPress,
  disabled,
  loading,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}) => (
  <TouchableOpacity
    style={[s.button, (disabled || loading) && s.buttonDisabled]}
    activeOpacity={0.85}
    onPress={onPress}
    disabled={disabled || loading}
  >
    {loading ? (
      <ActivityIndicator color={AUTH.white} size="small" />
    ) : (
      <Text style={s.buttonText}>{title}</Text>
    )}
  </TouchableOpacity>
);

// ── Links: teal ("Forgot password?", "Resend OTP", "Back to login") or quiet grey ──
export const AuthLink = ({
  title,
  onPress,
  quiet,
  style,
}: {
  title: string;
  onPress: () => void;
  quiet?: boolean;
  style?: any;
}) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.7}
    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    style={style}
  >
    <Text style={quiet ? s.quiet : s.accent}>{title}</Text>
  </TouchableOpacity>
);

/** "Resend OTP in 1:58" (grey, the time teal) — or the Resend OTP link once it may. */
export const ResendLine = ({
  seconds,
  onResend,
}: {
  seconds: number;
  onResend: () => void;
}) => {
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return (
    <View style={s.resend}>
      {seconds > 0 ? (
        <Text style={s.quiet}>
          Resend OTP in{' '}
          <Text style={s.resendTime}>
            {min}:{sec < 10 ? '0' : ''}
            {sec}
          </Text>
        </Text>
      ) : (
        <AuthLink title="Resend OTP" onPress={onResend} />
      )}
    </View>
  );
};

// ── Six code boxes ─────────────────────────────────────────────────────────────
// Each box on its own, so any one can be tapped and retyped. Typing moves on,
// backspace on an empty box steps back, and a pasted code fills the row.
export const OtpBoxes = ({
  width,
  invalid,
  onChange,
  onBoxFocus,
}: {
  /** The form's inner width the row must fit in. */
  width: number;
  invalid?: boolean;
  onChange: (code: string) => void;
  onBoxFocus?: () => void;
}) => {
  const refs = useRef<(TextInput | null)[]>([]);
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const [focusedIndex, setFocusedIndex] = useState(-1);

  const gap = 8;
  const box = Math.max(36, Math.min(48, Math.floor((width - gap * 5) / 6)));

  const update = (next: string[]) => {
    setDigits(next);
    onChange(next.join(''));
  };

  const handleChange = (index: number, text: string) => {
    const typed = text.replace(/\D/g, '');
    const next = [...digits];
    if (!typed) {
      next[index] = '';
      update(next);
      return;
    }
    if (typed.length > 2) {
      // A pasted code: fill from this box on.
      let i = index;
      for (const char of typed) {
        if (i > 5) break;
        next[i] = char;
        i += 1;
      }
      update(next);
      refs.current[Math.min(i, 5)]?.focus();
      return;
    }
    // The newest digit, so typing on a filled box replaces it.
    next[index] = typed[typed.length - 1];
    update(next);
    if (index < 5) {
      refs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      update(next);
      refs.current[index - 1]?.focus();
    }
  };

  return (
    <View style={[s.otpRow, { gap }]}>
      {digits.map((digit, index) => {
        const filled = !!digit;
        const focused = focusedIndex === index;
        return (
          <TextInput
            key={index}
            ref={r => {
              refs.current[index] = r;
            }}
            style={[
              s.otpBox,
              { width: box, height: Math.round(box * 1.18) },
              (focused || filled) && { borderColor: AUTH.teal },
              filled && s.otpBoxFilled,
              invalid && s.otpBoxBad,
            ]}
            value={digit}
            onChangeText={t => handleChange(index, t)}
            onKeyPress={e => handleKeyPress(index, e.nativeEvent.key)}
            onFocus={() => {
              setFocusedIndex(index);
              onBoxFocus?.();
            }}
            onBlur={() => setFocusedIndex(-1)}
            keyboardType="number-pad"
            maxLength={6}
            selectTextOnFocus
            selectionColor={AUTH.teal}
            cursorColor={AUTH.teal}
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            accessibilityLabel={`Digit ${index + 1}`}
          />
        );
      })}
    </View>
  );
};

/** Where the code went, in one line: "ra****ta@gmail.com and WhatsApp +91 ••••••5914". */
export const sentToLine = (email?: string | null, mobile?: string | null) => {
  if (email && mobile) return `${email} and WhatsApp ${mobile}`;
  if (mobile) return `WhatsApp ${mobile}`;
  return email || 'your registered email';
};

// The form's side padding on the page — screens size the code row from it.
export const FORM_SIDE = 24;

const s = StyleSheet.create({
  flex: { flex: 1 },
  page: { flex: 1, backgroundColor: AUTH.white, overflow: 'hidden' },
  // Each glow spans the whole page and fades out inside it, so no edge of
  // its box shows on the page now that no card covers them.
  glow: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },

  scroll: { flexGrow: 1, paddingBottom: 22 },
  // Without a back button the logo sits as low as it would under one.
  scrollNoBack: { paddingTop: 54 },
  topRow: { paddingTop: 10, paddingBottom: 2 },
  // The back button: a white circle with a soft teal-tinted shadow and a teal
  // chevron, at the top left.
  back: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AUTH.white,
    marginLeft: 18,
    borderWidth: 1,
    borderColor: 'rgba(13,148,136,0.14)',
    boxShadow: '0 6px 16px -6px rgba(12,38,32,0.25)',
  },
  // Pushed to the bottom of the page; right above the keyboard while it is up.
  footer: { marginTop: 'auto', paddingTop: 22, alignItems: 'center' },

  form: { paddingHorizontal: FORM_SIDE, paddingTop: 24 },

  head: { alignItems: 'center', marginBottom: 30 },
  logo: { width: 80, height: 80, resizeMode: 'contain', marginBottom: 18 },
  // The website's display heading: Plus Jakarta Sans 800, tight.
  title: {
    fontFamily: FONT_HEADING,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: -1,
    color: AUTH.ink,
    textAlign: 'center',
  },
  // Its own family too: every Text gets Geist first (utils/appFont), so a
  // nested one would not inherit the heading's.
  titleAccent: { fontFamily: FONT_HEADING, color: AUTH.teal },
  // Two lines at most (it shrinks a little before it would take a third).
  sub: {
    marginTop: 10,
    maxWidth: 330,
    fontSize: 14,
    lineHeight: 21,
    color: AUTH.muted,
    textAlign: 'center',
  },

  fieldWrap: { paddingTop: 8, marginBottom: 18 },
  field: {
    height: 52,
    borderWidth: 1.5,
    borderRadius: 100,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: AUTH.white,
  },
  input: {
    flex: 1,
    height: '100%',
    paddingVertical: 0,
    paddingHorizontal: 0,
    fontSize: 15,
  },
  fieldName: {
    position: 'absolute',
    top: 1,
    left: 18,
    maxWidth: '80%',
    paddingHorizontal: 6,
    backgroundColor: AUTH.white,
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '600',
  },
  fieldError: {
    marginTop: 6,
    marginLeft: 22,
    fontSize: 12,
    lineHeight: 16,
    color: AUTH.red,
  },

  error: {
    marginTop: -6,
    marginBottom: 14,
    fontSize: 12,
    lineHeight: 16,
    color: AUTH.red,
    marginLeft: 22,
  },
  errorCenter: { marginLeft: 0, marginTop: 0, textAlign: 'center' },

  button: {
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AUTH.teal,
    boxShadow: '0 12px 26px -12px rgba(13,148,136,0.7)',
  },
  buttonDisabled: { opacity: 0.6, boxShadow: 'none' },
  buttonText: {
    color: AUTH.white,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.1,
  },

  accent: { fontSize: 14, fontWeight: '600', color: AUTH.teal700 },
  quiet: { fontSize: 14, color: AUTH.muted, textAlign: 'center' },

  resend: { alignItems: 'center', marginTop: 18 },
  resendTime: { fontWeight: '700', color: AUTH.teal700 },

  otpRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 18 },
  otpBox: {
    borderWidth: 1.5,
    borderColor: AUTH.line,
    borderRadius: 14,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    padding: 0,
    backgroundColor: AUTH.white,
    color: AUTH.ink,
  },
  otpBoxFilled: { backgroundColor: AUTH.teal50, color: AUTH.teal },
  otpBoxBad: {
    borderColor: AUTH.red,
    backgroundColor: AUTH.white,
    color: AUTH.red,
  },
});
