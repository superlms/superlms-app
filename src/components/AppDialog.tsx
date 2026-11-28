import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AlertButton,
  AlertOptions,
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { FONT_HEADING } from '../utils/appFont';

/**
 * The app's popup, drawn as the Super Admin panel's are (the web's logout
 * card, partials/delete-confirm): a soft dark shade; a white card with round
 * corners; at its top a peach panel with a white sheet rising from its foot —
 * the heavy heading and a grey line or two centred on it; then the buttons as
 * pills — Cancel white with a hairline edge, a destructive one rose, any other
 * the website's teal. Two share a row (Cancel first), three or more stack with
 * Cancel last. The card comes in with a small rise. Always light, as the web's.
 *
 *   <AppDialog
 *     visible={open}
 *     title="Delete event?"
 *     message="It will be removed for everyone."
 *     actions={[
 *       { text: 'Cancel', style: 'cancel', onPress: close },
 *       { text: 'Delete', style: 'destructive', onPress: remove, loading: deleting },
 *     ]}
 *     onRequestClose={close}
 *   />
 *
 * For a one-off message or question, AppAlert.alert() takes Alert.alert()'s
 * arguments and shows the same card; AppAlertHost, mounted once in App.tsx,
 * draws it.
 */

// The web card's colours.
const C = {
  ink: '#0c2620',
  muted: '#6b7c76',
  edge: '#e5eae8',
  rose: '#f0506e',
  teal: '#0d9488',
  white: '#ffffff',
};

export interface DialogAction {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
  // A spinner in the button; every button waits until it settles.
  loading?: boolean;
}

// A label longer than this doesn't fit half the card, so the buttons stack.
const ROW_LABEL_MAX = 16;

export const AppDialog = ({
  visible,
  title,
  message,
  actions,
  onRequestClose,
  onBackdropPress,
}: {
  visible: boolean;
  title?: string;
  message?: string;
  actions: DialogAction[];
  // Android's back button.
  onRequestClose?: () => void;
  // A tap outside the card; ignored when not given.
  onBackdropPress?: () => void;
}) => {
  const busy = actions.some(a => a.loading);
  const stacked =
    actions.length > 2 || (actions.length === 2 && actions.some(a => a.text.length > ROW_LABEL_MAX));
  // In a row Cancel comes first; stacked, it goes last.
  const cancels = actions.filter(a => a.style === 'cancel');
  const others = actions.filter(a => a.style !== 'cancel');
  const ordered = stacked ? [...others, ...cancels] : [...cancels, ...others];

  // A small rise as the card comes in, as the overlay fades.
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    rise.setValue(0);
    Animated.timing(rise, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [visible, rise]);


  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => !busy && onRequestClose?.()}
    >
      <View style={s.overlay}>
        {!!onBackdropPress && (
          <Pressable style={StyleSheet.absoluteFill} disabled={busy} onPress={onBackdropPress} />
        )}
        <Animated.View
          style={[
            s.card,
            {
              opacity: rise,
              transform: [{ scale: rise.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }],
            },
          ]}
        >
          {(!!title || !!message) && (
            <LinearGradient
              colors={['#fde6cf', '#f7c9a0']}
              start={{ x: 0.33, y: 0 }}
              end={{ x: 0.67, y: 1 }}
              style={s.stage}
            >
              <View style={s.panel}>
                {!!title && <Text style={s.title}>{title}</Text>}
                {!!message && <Text style={[s.message, !title && s.messageAlone]}>{message}</Text>}
              </View>
            </LinearGradient>
          )}

          <View style={[s.actions, stacked && s.actionsStacked]}>
            {ordered.map((a, i) => {
              const kind = a.style === 'cancel' ? 'ghost' : a.style === 'destructive' ? 'danger' : 'primary';
              return (
                <TouchableOpacity
                  key={`${i}:${a.text}`}
                  style={[s.btn, s[kind], !stacked && s.btnInRow, a.loading && s.btnBusy]}
                  activeOpacity={0.8}
                  disabled={busy}
                  onPress={a.onPress}
                  accessibilityRole="button"
                >
                  {a.loading ? (
                    <ActivityIndicator size="small" color={kind === 'ghost' ? C.ink : C.white} />
                  ) : (
                    <Text style={[s.btnText, kind === 'ghost' && s.btnTextGhost]} numberOfLines={1}>
                      {a.text}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

// ── AppAlert: Alert.alert(), in the app's popup ─────────────────────────────
interface AlertRequest {
  title: string;
  message?: string;
  buttons?: AlertButton[];
  options?: AlertOptions;
}

// Popups asked for while one is open wait their turn.
const queue: AlertRequest[] = [];
let show: ((request: AlertRequest | null) => void) | null = null;

export const AppAlert = {
  alert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions) {
    // Nothing mounted to draw it yet — the system alert stands in.
    if (!show) return Alert.alert(title, message, buttons, options);
    queue.push({ title, message, buttons, options });
    if (queue.length === 1) show(queue[0]);
  },
};

// Close the popup on screen and bring up the next one waiting, if any.
const advance = () => {
  queue.shift();
  show?.(queue[0] ?? null);
};

export const AppAlertHost = () => {
  const [current, setCurrent] = useState<AlertRequest | null>(null);
  // The last popup stays drawn while it fades out.
  const last = useRef<AlertRequest | null>(null);
  if (current) last.current = current;

  useEffect(() => {
    show = setCurrent;
    setCurrent(queue[0] ?? null);
    return () => {
      show = null;
    };
  }, []);

  const req = current ?? last.current;
  if (!req) return null;

  const buttons: AlertButton[] = req.buttons?.length ? req.buttons : [{ text: 'OK' }];

  const press = (b: AlertButton) => {
    if (!current) return;
    advance();
    b.onPress?.();
  };

  const dismiss = () => {
    if (!current) return;
    advance();
    req.options?.onDismiss?.();
  };

  // Back closes a cancelable popup; otherwise it means Cancel, or the only button.
  const onBack = () => {
    if (req.options?.cancelable) return dismiss();
    const cancel = buttons.find(b => b.style === 'cancel') ?? (buttons.length === 1 ? buttons[0] : undefined);
    if (cancel) press(cancel);
  };

  return (
    <AppDialog
      visible={!!current}
      title={req.title}
      message={req.message}
      actions={buttons.map(b => ({ text: b.text ?? 'OK', style: b.style, onPress: () => press(b) }))}
      onRequestClose={onBack}
      onBackdropPress={req.options?.cancelable ? dismiss : undefined}
    />
  );
};

// The web card's measures (partials/delete-confirm.blade.php).
const __mk_s = () => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12,38,32,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: C.white,
    borderRadius: 26,
    overflow: 'hidden',
    boxShadow: '0 2px 4px rgba(12,38,32,0.05), 0 44px 90px -30px rgba(12,38,32,0.45)',
  },

  // The peach panel, and the white sheet rising from its foot
  stage: {
    marginTop: 10,
    marginHorizontal: 10,
    paddingTop: 26,
    paddingHorizontal: 22,
    borderRadius: 20,
    overflow: 'hidden',
  },
  panel: {
    marginBottom: -16,
    paddingTop: 26,
    paddingHorizontal: 22,
    paddingBottom: 40,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: C.white,
    alignItems: 'center',
    boxShadow: '0 12px 30px -16px rgba(12,38,32,0.35)',
  },
  title: {
    fontFamily: FONT_HEADING,
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: C.ink,
    textAlign: 'center',
  },
  message: { marginTop: 8, fontSize: 14, lineHeight: 22, color: C.muted, textAlign: 'center' },
  messageAlone: { marginTop: 0 },

  // Buttons: pills, side by side or stacked
  actions: { flexDirection: 'row', gap: 10, paddingTop: 20, paddingHorizontal: 22, paddingBottom: 22 },
  actionsStacked: { flexDirection: 'column' },
  btn: {
    height: 46,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnInRow: { flex: 1 },
  ghost: { backgroundColor: C.white, borderColor: C.edge },
  danger: { backgroundColor: C.rose },
  primary: { backgroundColor: C.teal },
  btnBusy: { opacity: 0.7 },
  btnText: { fontSize: 15, fontWeight: '500', letterSpacing: -0.15, color: C.white },
  btnTextGhost: { color: C.ink },
});

// Always light, as the web's card is.
const s = __mk_s();
