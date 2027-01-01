import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import SavingButton from '../../components/SavingButton';
import { POP_COLORS } from '../../components/popLook';
import { usePopBlur } from '../../components/popBlur';
import { useKeyboardHeight } from '../../hooks/useKeyboardLift';
import { FONT_HEADING } from '../../utils/appFont';
import { OutlinedField } from '../teacherStudents/outlinedFormUi';
import { SITE } from '../more/siteLook';

/**
 * The bottom sheet a chapter or a topic is added and edited in, in the
 * website's look: what it is for, its fields, then Cancel and the save as two
 * pills. It rides up with the keyboard.
 */
export const SyllabusSheet = ({
  visible,
  title,
  subtitle,
  saveLabel,
  busyLabel,
  saving,
  canSave,
  onClose,
  onSave,
  children,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  saveLabel: string;
  busyLabel: string;
  saving: boolean;
  canSave: boolean;
  onClose: () => void;
  onSave: () => void;
  children: React.ReactNode;
}) => {
  usePopBlur(visible);

  // Inside the popup the screen's insets can come through as zero — the
  // window's own insets, measured at launch, fill in.
  const contextInsets = useSafeAreaInsets();
  const bottom = Math.max(contextInsets.bottom, initialWindowMetrics?.insets.bottom ?? 0);

  // The sheet rides up with the keyboard as it opens, instead of jumping.
  const keyboardHeight = useKeyboardHeight();
  const liftStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -Math.max(0, keyboardHeight.value - bottom) }],
  }));

  const close = () => {
    if (!saving) onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
    >
      <View style={s.backdrop}>
        {/* Tap outside to close */}
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />

        <Animated.View style={liftStyle}>
          <View style={[s.sheet, { paddingBottom: bottom + 20 }]}>
            <View style={s.handle} />
            <Text style={s.title}>{title}</Text>
            {!!subtitle && (
              <Text style={s.sub} numberOfLines={1}>
                {subtitle}
              </Text>
            )}

            <ScrollView
              style={s.fields}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>

            <View style={s.actions}>
              <TouchableOpacity
                style={[s.btn, s.ghost]}
                onPress={close}
                activeOpacity={0.75}
                disabled={saving}
                accessibilityRole="button"
              >
                <Text style={s.ghostText}>Cancel</Text>
              </TouchableOpacity>
              <SavingButton
                label={saveLabel}
                busy={saving}
                busyLabel={busyLabel}
                onPress={onSave}
                disabled={!canSave}
                style={[s.btn, s.primary]}
                textStyle={s.primaryText}
              />
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

/** A name and its place in the order: what a chapter and a topic both have. */
export const NameOrderFields = ({
  nameLabel,
  namePlaceholder,
  name,
  onName,
  order,
  onOrder,
  autoFocus,
}: {
  nameLabel: string;
  namePlaceholder: string;
  name: string;
  onName: (t: string) => void;
  order: string;
  onOrder: (t: string) => void;
  autoFocus?: boolean;
}) => (
  <>
    <OutlinedField
      label={nameLabel}
      value={name}
      onChangeText={onName}
      placeholder={namePlaceholder}
      autoFocus={autoFocus}
    />
    <OutlinedField
      label="Order"
      value={order}
      onChangeText={(t: string) => onOrder(t.replace(/[^0-9]/g, ''))}
      placeholder="e.g. 1"
      keyboardType="number-pad"
    />
  </>
);

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(12,38,32,0.35)', justifyContent: 'flex-end' },
  sheet: {
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: SITE.white,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    marginBottom: 14,
    borderRadius: 2,
    backgroundColor: POP_COLORS.edge,
  },
  title: {
    fontFamily: FONT_HEADING,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  sub: { marginTop: 2, fontSize: 13, lineHeight: 18, color: SITE.muted },
  fields: { maxHeight: 380, flexGrow: 0, marginTop: 6 },

  actions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  btn: { flex: 1, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  ghost: { borderWidth: 1, borderColor: SITE.edge, backgroundColor: SITE.white },
  ghostText: { fontSize: 15, fontWeight: '500', color: SITE.ink },
  primary: { backgroundColor: SITE.teal },
  primaryText: { fontSize: 15, fontWeight: '600', color: SITE.white },
});
