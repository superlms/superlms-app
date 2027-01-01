import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import VectorIcon from '../../components/VectorIcon';
import { useKeyboardLiftStyle } from '../../hooks/useKeyboardLift';
import { updatePassword } from '../../api/authApi';
import { FONT_HEADING } from '../../utils/appFont';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SITE, SitePage } from '../more/siteLook';
import { AppDialog } from '../../components/AppDialog';
import { useRevealFocused } from '../admin/adminProfileUi';
import {
  OutlinedPasswordField,
  PasswordBox,
  PasswordWrong,
  SaveButton,
  SaveState,
  passwordServerWrong,
} from '../teacherStudents/outlinedFormUi';

/**
 * Change Password in the website's look: each box a pill with its name in the
 * border (and an eye to show what was typed), teal once filled, a heading over
 * each part and a line between them, and Change Password at the foot, above the
 * keyboard. A box the save stops at turns red with what is wrong under it, one
 * at a time, until it is typed in again.
 */

// Mirrors the backend update-password validation rules so the checklist
// and the API accept exactly the same passwords.
const passwordRules: { label: string; test: (p: string) => boolean }[] = [
  { label: 'At least 8 characters', test: p => p.length >= 8 },
  { label: 'One lowercase letter (a-z)', test: p => /[a-z]/.test(p) },
  { label: 'One uppercase letter (A-Z)', test: p => /[A-Z]/.test(p) },
  { label: 'One number (0-9)', test: p => /[0-9]/.test(p) },
  { label: 'One special character (@ $ ! % * # ? &)', test: p => /[@$!%*#?&]/.test(p) },
];

const ChangePasswordScreen = () => {
  const navigation = useNavigation<any>();
  const [current, setCurrent] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirm, setConfirm] = useState('');
  // The box the last save stopped at (or none, for what the server said of the whole).
  const [wrong, setWrong] = useState<PasswordWrong | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [successMsg, setSuccessMsg] = useState('');
  // A quick second tap, before the button has greyed out, does nothing.
  const busy = useRef(false);

  const currentRef = useRef<TextInput>(null);
  const nextRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);
  const refs: Record<PasswordBox, React.RefObject<TextInput | null>> = {
    current: currentRef,
    next: nextRef,
    confirm: confirmRef,
  };

  const lift = useKeyboardLiftStyle();
  const { ref: scrollRef, scrollProps } = useRevealFocused();

  // Typing in the box that was wrong clears it.
  const typed = (box: PasswordBox, set: (v: string) => void) => (v: string) => {
    set(v);
    setWrong(w => (w && (w.box === box || w.box === null) ? null : w));
  };
  const errorOf = (box: PasswordBox) => (wrong?.box === box ? wrong.message : null);

  const stop = (w: PasswordWrong) => {
    setWrong(w);
    if (w.box) refs[w.box].current?.focus();
  };

  const handleChange = async () => {
    if (busy.current) return;
    if (!current) return stop({ box: 'current', message: 'Enter your current password.' });
    if (!newPass) return stop({ box: 'next', message: 'Enter a new password.' });
    const unmet = passwordRules.find(r => !r.test(newPass));
    if (unmet) return stop({ box: 'next', message: `Password needs: ${unmet.label.toLowerCase()}.` });
    if (!confirm) return stop({ box: 'confirm', message: 'Enter the new password again.' });
    if (newPass !== confirm) return stop({ box: 'confirm', message: 'Passwords do not match.' });

    setWrong(null);
    busy.current = true;
    setSaveState('saving');
    try {
      const res = await updatePassword(current, newPass, confirm);
      setSaveState('done');
      setSuccessMsg(res.message || 'Your password has been changed.');
    } catch (err: any) {
      busy.current = false;
      setSaveState('idle');
      stop(passwordServerWrong(err, 'Failed to change password. Please try again.'));
    }
  };

  const matches = newPass === confirm;

  return (
    <SitePage>
      <AttendanceHeader title="Change Password" onBack={() => navigation.goBack()} />
      <Animated.View style={[s.flex, lift]}>
        <ScrollView ref={scrollRef} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} {...scrollProps}>
          <Text style={s.heading}>Current</Text>
          <OutlinedPasswordField
            ref={currentRef}
            required
            label="Current Password"
            placeholder="Enter current password"
            value={current}
            onChangeText={typed('current', setCurrent)}
            error={errorOf('current')}
            returnKeyType="next"
            onSubmitEditing={() => nextRef.current?.focus()}
          />

          <View style={s.rule} />
          <Text style={s.heading}>New</Text>
          <OutlinedPasswordField
            ref={nextRef}
            required
            label="New Password"
            placeholder="Enter new password"
            value={newPass}
            onChangeText={typed('next', setNewPass)}
            error={errorOf('next')}
            returnKeyType="next"
            onSubmitEditing={() => confirmRef.current?.focus()}
          />
          <OutlinedPasswordField
            ref={confirmRef}
            required
            label="Confirm New Password"
            placeholder="Confirm new password"
            value={confirm}
            onChangeText={typed('confirm', setConfirm)}
            error={errorOf('confirm')}
            returnKeyType="done"
            onSubmitEditing={handleChange}
          />

          {/* Requirements checklist */}
          <View style={s.rules}>
            {passwordRules.map(rule => {
              const met = rule.test(newPass);
              return (
                <View key={rule.label} style={s.ruleRow}>
                  <VectorIcon
                    iconSet="Ionicons"
                    iconName={met ? 'checkmark-circle' : 'ellipse-outline'}
                    size={16}
                    color={met ? SITE.teal : SITE.hint}
                  />
                  <Text style={[s.ruleText, met && s.ruleTextMet]}>{rule.label}</Text>
                </View>
              );
            })}
            {!!confirm && (
              <View style={s.ruleRow}>
                <VectorIcon
                  iconSet="Ionicons"
                  iconName={matches ? 'checkmark-circle' : 'close-circle'}
                  size={16}
                  color={matches ? SITE.teal : SITE.red}
                />
                <Text style={[s.ruleText, matches ? s.ruleTextMet : s.ruleTextFail]}>Passwords match</Text>
              </View>
            )}
          </View>

          {/* What the server said that is about none of the boxes */}
          {!!wrong && !wrong.box && <Text style={s.errorText}>{wrong.message}</Text>}

          <View style={s.tail} />
        </ScrollView>

        {/* Change Password stays in reach at the foot */}
        <View style={s.footer}>
          <SaveButton
            state={saveState}
            icon="lock-closed-outline"
            label="Change Password"
            busyLabel="Changing password"
            doneLabel="Password changed"
            onPress={handleChange}
          />
        </View>
      </Animated.View>

      {/* Success acknowledgement */}
      <AppDialog
        visible={!!successMsg}
        title="Password changed"
        message={successMsg}
        actions={[
          {
            text: 'Done',
            onPress: () => {
              setSuccessMsg('');
              navigation.goBack();
            },
          },
        ]}
        onRequestClose={() => navigation.goBack()}
      />
    </SitePage>
  );
};

export default ChangePasswordScreen;

const s = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16 },
  tail: { height: 24 },

  heading: {
    fontFamily: FONT_HEADING,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  rule: { height: 1, marginTop: 20, marginBottom: 16, backgroundColor: SITE.edge },

  // Rules
  rules: { gap: 7, marginTop: 18, marginLeft: 4 },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ruleText: { fontSize: 13, lineHeight: 18, color: SITE.muted },
  ruleTextMet: { color: SITE.teal700 },
  ruleTextFail: { color: SITE.red },

  // Error
  errorText: { marginTop: 16, fontSize: 13, lineHeight: 18, color: SITE.red },

  // Save, at the foot (the app's root keeps clear of the phone's own bar below)
  footer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: SITE.edge,
    backgroundColor: SITE.white,
  },
});
