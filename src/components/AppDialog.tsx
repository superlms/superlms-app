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
import { usePopBlur } from './popBlur';
import { POP, POP_COLORS as C } from './popLook';

/**
 * The app's popup, in the web panels' simple look (components/popLook): a soft
 * dark shade; a plain white card — the title and a grey line or two from the
 * left; then the buttons as pills — Cancel white with a hairline edge, a
 * destructive one rose, any other the website's teal. Two share a row (Cancel
 * first), three or more stack with Cancel last. The card comes in with a small
 * rise. Always light, as the web's.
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

export interface DialogAction {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
  // A spinner in the button; every button waits until it settles.
  loading?: boolean;
}

// A label longer than this doesn't fit half the card, so the buttons stack.
const ROW_LABEL_MAX = 10;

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
  usePopBlur(visible);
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
          <View>
            {!!title && <Text style={s.title}>{title}</Text>}
            {!!message && <Text style={[s.message, !title && s.messageAlone]}>{message}</Text>}
          </View>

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

const __mk_s = () => StyleSheet.create({
  overlay: POP.overlay,
  // Tall enough to stay nearly square however short the message, the buttons at
  // its foot.
  card: { ...POP.card, minHeight: 204, justifyContent: 'space-between' },
  title: POP.title,
  message: POP.message,
  messageAlone: { marginTop: 0 },

  // Buttons: pills, side by side or stacked
  actions: POP.actions,
  actionsStacked: { flexDirection: 'column' },
  btn: POP.btn,
  btnInRow: { flex: 1 },
  ghost: POP.ghost,
  danger: POP.danger,
  primary: POP.primary,
  btnBusy: { opacity: 0.7 },
  btnText: POP.btnText,
  btnTextGhost: POP.btnTextGhost,
});

// Always light, as the web's card is.
const s = __mk_s();
