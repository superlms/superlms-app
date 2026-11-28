// The sign-in screens (Login, its Verify OTP step, and Forgot Password's
// three steps) in the superlms.in website's look — the same one the web
// panels' sign-in pages use (user's ask of 2026-11-27):
//
//   - a white page with the website's soft teal glow (top right) and olive
//     glow (bottom left); the form sits straight on it, with no card around
//     it (user's ask of 2026-11-28) — top to bottom: the logo, the heading,
//     the line under it, then the fields and buttons;
//   - optionally a header bar on top: a back button and the screen's name
//     (Forgot Password);
//   - the logo on its own, a heavy display heading whose last word is teal,
//     and a quiet grey line under it;
//   - pill fields with their NAME ON THE BORDER: grey while empty, a teal edge
//     while typing, teal edge, name and text once filled, red (with its
//     message under it) while wrong — until typed in again;
//   - the website's teal pill button, teal links, rounded code boxes that turn
//     pale teal once filled.
//
// Everything here is plain React Native (no new native module), so it ships
// in an over-the-air update.
import React, { forwardRef, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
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

// ── Page: glows, an optional header bar, the form ─────────────────────────────
export const AuthPage = ({
  children,
  title,
  onBack,
  scrollRef,
}: {
  children: React.ReactNode;
  /** A header bar on top with this name in the middle (and the back button). */
  title?: string;
  /** The back button: in the header bar, or round above the form without one. */
  onBack?: () => void;
  scrollRef?: React.RefObject<ScrollView | null>;
}) => {
  const insets = useSafeAreaInsets();
  const backButton = (style: any, icon: string, size: number) => (
    <TouchableOpacity
      style={style}
      onPress={onBack}
      activeOpacity={0.8}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityLabel="Back"
    >
      <VectorIcon iconSet="Ionicons" iconName={icon} size={size} color={AUTH.ink} />
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView style={s.flex} behavior="padding">
      <View style={s.page}>
        <StatusBar barStyle="dark-content" backgroundColor={AUTH.white} />

        {/* The website's two soft glows */}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(13,148,136,0.16)', 'rgba(13,148,136,0.05)', 'rgba(13,148,136,0)']}
          locations={[0, 0.45, 1]}
          start={{ x: 1, y: 0 }}
          end={{ x: 0.15, y: 0.6 }}
          style={s.glowTeal}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(134,168,58,0.15)', 'rgba(134,168,58,0.05)', 'rgba(134,168,58,0)']}
          locations={[0, 0.45, 1]}
          start={{ x: 0, y: 1 }}
          end={{ x: 0.85, y: 0.35 }}
          style={s.glowOlive}
        />

        {/* The header bar, as the app's other screens have it: back on the
            left, the screen's name in the middle. */}
        {title ? (
          <View style={[s.bar, { paddingTop: insets.top, height: insets.top + 60 }]}>
            <View style={s.barSide}>{onBack ? backButton(s.barBack, 'chevron-back', 22) : null}</View>
            <Text style={s.barTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
              {title}
            </Text>
            <View style={s.barSide} />
          </View>
        ) : null}

        <ScrollView
          ref={scrollRef as any}
          contentContainerStyle={[s.scroll, { paddingTop: title ? 0 : insets.top + 14 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {title ? null : onBack ? backButton(s.back, 'arrow-back', 20) : <View style={s.backSpace} />}

          {/* The form straight on the page: logo, heading, line, fields, buttons. */}
          <View style={s.form}>{children}</View>

          {/* Room to scroll the button above the keyboard */}
          <View style={s.keyboardSpace} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
};

// ── Logo, heading with its teal word, the grey line under it ─────────────────
export const AuthHeading = ({
  lead,
  accent,
  sub,
  onSubLayout,
}: {
  lead: string;
  accent: string;
  sub: React.ReactNode;
  /** The line's y inside the card — screens scroll to it over the keyboard. */
  onSubLayout?: (y: number) => void;
}) => (
  <View style={s.head}>
    <Image source={require('../../assets/logo.png')} style={s.logo} />
    <Text style={s.title}>
      {lead} <Text style={s.titleAccent}>{accent}</Text>
    </Text>
    <Text style={s.sub} onLayout={e => onSubLayout?.(e.nativeEvent.layout.y)}>
      {sub}
    </Text>
  </View>
);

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
export const AuthError = ({ children, center }: { children?: string; center?: boolean }) =>
  children ? <Text style={[s.error, center && s.errorCenter]}>{children}</Text> : null;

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

// ── Links: teal ("Forgot password?", "Resend OTP") and quiet grey ("Back to login") ──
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
export const ResendLine = ({ seconds, onResend }: { seconds: number; onResend: () => void }) => {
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
  glowTeal: { position: 'absolute', top: 0, right: 0, width: '100%', height: '62%' },
  glowOlive: { position: 'absolute', bottom: 0, left: 0, width: '100%', height: '55%' },

  // The header bar: as components/Header draws it (60 high, a round back
  // button, the name in the middle in the heading font), in the auth colours.
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  barSide: { width: 36 },
  barBack: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AUTH.white,
    borderWidth: 1,
    borderColor: AUTH.line,
  },
  barTitle: {
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
    fontFamily: FONT_HEADING,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: AUTH.ink,
  },

  scroll: { flexGrow: 1, paddingBottom: 20 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AUTH.white,
    marginLeft: 16,
    boxShadow: '0 4px 14px -4px rgba(12,38,32,0.22)',
  },
  backSpace: { height: 40 },

  form: { paddingHorizontal: FORM_SIDE, paddingTop: 24 },
  keyboardSpace: { height: 90 },

  head: { alignItems: 'center', marginBottom: 30 },
  logo: { width: 60, height: 60, resizeMode: 'contain', marginBottom: 16 },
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
  sub: {
    marginTop: 10,
    maxWidth: 300,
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
  input: { flex: 1, height: '100%', paddingVertical: 0, paddingHorizontal: 0, fontSize: 15 },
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
  fieldError: { marginTop: 6, marginLeft: 22, fontSize: 12, lineHeight: 16, color: AUTH.red },

  error: { marginTop: -6, marginBottom: 14, fontSize: 12, lineHeight: 16, color: AUTH.red, marginLeft: 22 },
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
  buttonText: { color: AUTH.white, fontSize: 16, fontWeight: '600', letterSpacing: -0.1 },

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
  otpBoxBad: { borderColor: AUTH.red, backgroundColor: AUTH.white, color: AUTH.red },
});
