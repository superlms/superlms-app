import { StyleSheet, Text, View, ScrollView, useWindowDimensions } from 'react-native';
import React, { useState, useEffect, useRef } from 'react';
import VectorIcon from '../../components/VectorIcon';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  forgotPassword,
  verifyOtp,
  resendOtp,
  changePassword,
} from '../../api/authApi';
import { addAccount } from '../../api/switchAccountApi';
import { upsertAccount } from '../../utils/accountStore';
import { AppAlert } from '../../components/AppDialog';
import {
  AUTH,
  AuthPage,
  AuthHeading,
  AuthField,
  AuthButton,
  AuthLink,
  AuthError,
  OtpBoxes,
  ResendLine,
  sentToLine,
  FORM_SIDE,
} from './authLook';

// Mirrors the backend change-password validation rules so the checklist
// and the API accept exactly the same passwords.
const passwordRules: { label: string; test: (p: string) => boolean }[] = [
  { label: 'At least 8 characters', test: p => p.length >= 8 },
  { label: 'One lowercase letter (a-z)', test: p => /[a-z]/.test(p) },
  { label: 'One uppercase letter (A-Z)', test: p => /[A-Z]/.test(p) },
  { label: 'One number (0-9)', test: p => /[0-9]/.test(p) },
  {
    label: 'One special character (@ $ ! % * # ? &)',
    test: p => /[@$!%*#?&]/.test(p),
  },
];

// A rule under the new password, as on the web: a grey dot while unmet, a
// green tick once met, a red cross for one a try left unmet.
const Rule = ({ label, state }: { label: string; state: 'idle' | 'ok' | 'bad' }) => (
  <View style={styles.ruleRow}>
    <View
      style={[
        styles.ruleIco,
        state === 'ok' && styles.ruleIcoOk,
        state === 'bad' && styles.ruleIcoBad,
      ]}
    >
      <VectorIcon
        iconSet="Ionicons"
        iconName={state === 'bad' ? 'close' : state === 'ok' ? 'checkmark' : 'ellipse'}
        size={state === 'idle' ? 5 : 11}
        color={state === 'ok' ? AUTH.green : state === 'bad' ? AUTH.red : AUTH.hint}
      />
    </View>
    <Text
      style={[
        styles.ruleText,
        state === 'ok' && { color: AUTH.green },
        state === 'bad' && { color: AUTH.red },
      ]}
    >
      {label}
    </Text>
  </View>
);

// Forgot Password in the website's look (./authLook), in three steps:
// who you are → the code (sent by email and on WhatsApp) → the new password.
const ForgotPasswordScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  // Opened from Add account after a wrong password: once the password is
  // changed, that account is added with the new one.
  const addAccountIdentifier: string | undefined = route.params?.addAccountIdentifier;
  const scrollRef = useRef<ScrollView>(null);
  const [step, setStep] = useState(1);
  const { width: windowWidth } = useWindowDimensions();
  const rowWidth = windowWidth - FORM_SIDE * 2;

  // Edge-to-edge Android ignores adjustResize, so scroll the form above the
  // keyboard ourselves once the keyboard animation has started — up to the
  // line under the heading, so the view shows that line → the button.
  const subYRef = useRef(0);
  const scrollFormIntoView = () => {
    setTimeout(
      () => scrollRef.current?.scrollTo({ y: Math.max(subYRef.current, 0), animated: true }),
      150,
    );
  };
  const onSubLayout = (y: number) => {
    subYRef.current = y;
  };

  // What they sign in with: an admission number, a username or an email.
  const [identifier, setIdentifier] = useState<string>(
    route.params?.identifier ?? route.params?.email ?? '',
  );
  // Where the school sent the code, half hidden — the server says it.
  const [sentTo, setSentTo] = useState<string>('');
  const [sentMobile, setSentMobile] = useState<string>('');
  const [otp, setOtp] = useState('');
  const [userId, setUserId] = useState<string | number>('');
  // This reset's OTP request — only its own code is accepted.
  const [otpToken, setOtpToken] = useState<string | undefined>();
  const [timer, setTimer] = useState(120);
  const [loading, setLoading] = useState(false);
  // The step's message, under the field (or code row) it is about.
  const [error, setError] = useState('');
  const [codeBad, setCodeBad] = useState(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  // After a try: the rules it left unmet turn red.
  const [triedPassword, setTriedPassword] = useState(false);

  const goToStep = (next: number) => {
    setError('');
    setCodeBad(false);
    setStep(next);
  };

  // After a reset started from Add account: add that account with the new
  // password, then go back to where the user was — their own account stays
  // the one in use.
  const addResetAccount = async (addIdentifier: string, newPassword: string) => {
    try {
      const added = await addAccount({ identifier: addIdentifier, password: newPassword });
      // A school admin needs the emailed code, which this screen doesn't ask for.
      if ('otpRequired' in added) {
        throw new Error('A school admin account needs the code sent to its email.');
      }
      const { account, token } = added;
      await upsertAccount({
        user_id: account.user_id,
        user_type: account.user_type,
        name: account.name,
        email: account.email,
        image: account.image,
        organization: account.organization,
        class_info: account.class_info,
        token,
        added_at: Date.now(),
      });
      AppAlert.alert(
        'Account added',
        `Your password has been changed and ${account.name} has been added. Switch to it any time from Switch account.`,
      );
    } catch (e: any) {
      AppAlert.alert(
        'Password changed',
        `${e?.response?.data?.message ?? e?.message ?? 'The account could not be added.'} Add it again from Switch account with your new password.`,
      );
    }
    navigation.goBack();
  };

  const handleBackPress = () => {
    if (step === 1) {
      navigation.goBack();
    } else {
      goToStep(step - 1);
    }
  };

  // Timer for OTP
  useEffect(() => {
    if (step === 2 && timer > 0) {
      const interval = setInterval(() => {
        setTimer(prev => prev - 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [step, timer]);

  // ── Step 1: who you are → the code ──
  const requestCode = async () => {
    setLoading(true);
    setError('');
    try {
      console.log('[ForgotPassword] ➡️ Request:', { identifier: identifier.trim() });
      const res = await forgotPassword(identifier.trim());
      console.log('[ForgotPassword] ✅ Response:', JSON.stringify(res, null, 2));
      setUserId(res.user_id);
      setOtpToken(res.otp_token);
      setSentTo(res.email ?? '');
      setSentMobile(res.mobile ?? '');
      setTimer(120);
      goToStep(2);
    } catch (e: any) {
      console.log('[ForgotPassword] ❌ Error:', JSON.stringify(e?.response?.data, null, 2));
      setError(
        e?.response?.data?.message ?? e?.message ?? 'Failed to send OTP. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: a new code for the same request ──
  const resendCode = async () => {
    try {
      console.log('[ResendOTP] ➡️ Request:', { identifier, user_id: userId });
      // If the user_id was lost (e.g. after a reload), request a fresh OTP
      // through forgot-password instead of letting resend-otp fail with
      // "user id field is required".
      if (!userId) {
        const res = await forgotPassword(identifier.trim());
        setUserId(res.user_id);
        setOtpToken(res.otp_token);
        setSentTo(res.email ?? sentTo);
        setSentMobile(res.mobile ?? sentMobile);
      } else {
        const res = await resendOtp(identifier.trim(), userId, otpToken);
        if (!res.success) {
          throw new Error(res.message);
        }
        setOtpToken(res.otp_token);
        if (res.email || res.mobile) {
          setSentTo(res.email ?? '');
          setSentMobile(res.mobile ?? '');
        }
      }
      console.log('[ResendOTP] ✅ OTP resent');
      setTimer(120);
      setError('');
      setCodeBad(false);
    } catch (e: any) {
      console.log('[ResendOTP] ❌ Error:', JSON.stringify(e?.response?.data, null, 2));
      const msg = e?.response?.data?.message ?? e?.message ?? 'Failed to resend OTP.';
      // The backend throttles OTP requests ("Please wait N seconds before
      // requesting a new OTP."). Sync our countdown to it so Resend hides
      // until it will succeed.
      const waitMatch = String(msg).match(/(\d+)\s*second/i);
      if (waitMatch) {
        setTimer(parseInt(waitMatch[1], 10));
      }
      setError(msg);
    }
  };

  const checkCode = async () => {
    setLoading(true);
    setError('');
    try {
      await verifyOtp(otp, userId, otpToken);
      goToStep(3);
    } catch (e: any) {
      setCodeBad(true);
      setError(e?.response?.data?.message ?? 'Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 3: the new password ──
  const savePassword = async () => {
    setTriedPassword(true);
    const unmet = passwordRules.find(r => !r.test(password));
    if (unmet) {
      setError(`Password needs: ${unmet.label.toLowerCase()}.`);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      console.log('[ChangePassword] ➡️ Request:', { user_id: userId });
      const res = await changePassword(password, confirmPassword, userId, otpToken);
      console.log('[ChangePassword] ✅ Response:', JSON.stringify(res, null, 2));
      if (addAccountIdentifier) {
        await addResetAccount(addAccountIdentifier, password);
      } else {
        navigation.replace('Login');
      }
    } catch (e: any) {
      console.log('[ChangePassword] ❌ Error:', JSON.stringify(e?.response?.data, null, 2));
      setError(
        e?.response?.data?.message ??
          e?.message ??
          'Failed to change password. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const backToLogin = (
    <View style={styles.backRow}>
      <AuthLink title="Back to login" quiet onPress={() => navigation.goBack()} />
    </View>
  );

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <>
            <AuthHeading
              lead="Forgot"
              accent="Password?"
              sub="Enter your admission number or username and we'll send an OTP to your email and WhatsApp."
              onSubLayout={onSubLayout}
            />
            <AuthField
              label="Admission Number or Username"
              placeholder="2026DMO650015 or meera@tds"
              value={identifier}
              onChangeText={t => {
                setIdentifier(t);
                setError('');
              }}
              error={error || undefined}
              onFocus={scrollFormIntoView}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="send"
              onSubmitEditing={() => {
                if (!loading && identifier.trim()) requestCode();
              }}
            />
            <View style={styles.beforeButton} />
            <AuthButton
              title="Get OTP"
              onPress={requestCode}
              disabled={!identifier.trim()}
              loading={loading}
            />
            {backToLogin}
          </>
        );
      case 2:
        return (
          <>
            <AuthHeading
              lead="Verify"
              accent="OTP"
              sub={`Enter the 6-digit code sent to ${sentToLine(sentTo, sentMobile)}.`}
              onSubLayout={onSubLayout}
            />
            <OtpBoxes
              width={rowWidth}
              invalid={codeBad}
              onChange={text => {
                setOtp(text);
                setError('');
                setCodeBad(false);
              }}
              onBoxFocus={scrollFormIntoView}
            />
            <AuthError center>{error}</AuthError>
            {!!error && <View style={styles.gap} />}
            <AuthButton
              title="Verify OTP"
              onPress={checkCode}
              disabled={otp.length !== 6}
              loading={loading}
            />
            <ResendLine seconds={timer} onResend={resendCode} />
            {backToLogin}
          </>
        );
      case 3: {
        const mismatch = !!confirmPassword && password !== confirmPassword;
        return (
          <>
            <AuthHeading
              lead="Set New"
              accent="Password"
              sub="Create a new password for your account."
              onSubLayout={onSubLayout}
            />

            <AuthField
              label="New Password"
              placeholder="Enter new password"
              secure
              autoCapitalize="none"
              value={password}
              invalid={triedPassword && passwordRules.some(r => !r.test(password))}
              onChangeText={t => {
                setPassword(t);
                setError('');
              }}
              onFocus={scrollFormIntoView}
            />

            <View style={styles.ruleList}>
              {passwordRules.map(rule => {
                const met = rule.test(password);
                return (
                  <Rule
                    key={rule.label}
                    label={rule.label}
                    state={met ? 'ok' : triedPassword ? 'bad' : 'idle'}
                  />
                );
              })}
            </View>

            <AuthField
              label="Confirm Password"
              placeholder="Confirm new password"
              secure
              autoCapitalize="none"
              value={confirmPassword}
              invalid={mismatch}
              error={error || undefined}
              onChangeText={t => {
                setConfirmPassword(t);
                setError('');
              }}
              onFocus={scrollFormIntoView}
            />
            {!!confirmPassword && !error && (
              <View style={styles.matchRow}>
                <Rule label="Passwords match" state={mismatch ? 'bad' : 'ok'} />
              </View>
            )}

            <View style={styles.beforeButton} />
            <AuthButton
              title="Reset Password"
              onPress={savePassword}
              disabled={!password.trim() || !confirmPassword.trim()}
              loading={loading}
            />
            {backToLogin}
          </>
        );
      }
      default:
        return null;
    }
  };

  // The header bar names the screen on every step; its back button steps back
  // (from the first step, back to where they came from).
  return (
    <AuthPage scrollRef={scrollRef} title="Forgot Password" onBack={handleBackPress}>
      {renderStep()}
    </AuthPage>
  );
};

export default ForgotPasswordScreen;

const styles = StyleSheet.create({
  beforeButton: { height: 6 },
  gap: { height: 14 },
  backRow: { alignItems: 'center', marginTop: 18 },

  ruleList: { marginTop: -8, marginBottom: 16, marginLeft: 22, gap: 6 },
  matchRow: { marginTop: -10, marginBottom: 12, marginLeft: 22 },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ruleIco: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f4f6',
  },
  ruleIcoOk: { backgroundColor: '#dcfce7' },
  ruleIcoBad: { backgroundColor: '#fee2e2' },
  ruleText: { fontSize: 12, lineHeight: 16, color: AUTH.label },
});
