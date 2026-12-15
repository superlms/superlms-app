import { View, TextInput, StyleSheet } from 'react-native';
import React, { useRef, useState } from 'react';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { login, gotNoAnswer, NO_ANSWER_MESSAGE, type UserRole } from '../../api/authApi';
import { studentMustPayFirst } from '../../api/platformFeeApi';
import { AuthPage, AuthHeading, AuthField, AuthButton, AuthLink } from './authLook';

// Where each role lands after a successful login.
const destinationFor = (role: UserRole) => {
  switch (role) {
    case 'admin':
      return { name: 'AdminDashboard' as const, params: undefined };
    case 'accounts':
      return { name: 'AccountsDashboard' as const, params: undefined };
    default:
      // student & teacher share the main drawer app.
      return { name: 'DrawerRoot' as const, params: { userRole: role } };
  }
};

// The server's refusal, under the field it is about: a wrong password under
// Password, anything else (no such account, inactive…) under the first field.
const fieldFor = (msg: string): 'identifier' | 'password' =>
  /password/i.test(msg) ? 'password' : 'identifier';

// Login in the website's look (./authLook): the logo, "Welcome back", two
// pill fields with their names on the border, Continue — and Forgot password?
// at the bottom centre.
const LoginScreen = () => {
  const navigation = useNavigation<any>();
  const passwordRef = useRef<TextInput>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  // One message at a time, under the field it belongs to.
  const [error, setError] = useState<{ field: 'identifier' | 'password'; text: string } | null>(null);

  const canSubmit = !loading && !!identifier.trim() && !!password.trim();

  const handleLogin = async () => {
    if (!identifier.trim()) {
      setError({ field: 'identifier', text: 'Please enter your admission number or username.' });
      return;
    }
    if (!password.trim()) {
      setError({ field: 'password', text: 'Please enter your password.' });
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await login(identifier.trim(), password);

      // A school admin is signed in only after the code the server has just
      // sent them (the web admin login's rule); the OTP screen finishes it.
      if ('otpRequired' in res) {
        navigation.navigate('LoginOtp', {
          email: res.email,
          mobile: res.mobile,
          userId: res.userId,
          otpToken: res.otpToken,
          resendIn: res.resendIn,
        });
        return;
      }
      console.log('[Login] Success:', JSON.stringify({ role: res.role }, null, 2));

      // A student whose school has them pay the platform fee in the app, and
      // who has not yet, signs in to its payment screen.
      const fee = res.role === 'student' ? await studentMustPayFirst() : null;
      if (fee) {
        navigation.dispatch(
          CommonActions.reset({ index: 0, routes: [{ name: 'PlatformFee', params: { fee } }] }),
        );
        return;
      }

      const dest = destinationFor(res.role);
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: dest.name, params: dest.params }],
        }),
      );
    } catch (err: any) {
      console.log('[Login] Error status:', err?.response?.status);
      console.log('[Login] Error data:', JSON.stringify(err?.response?.data, null, 2));

      const msg: string = gotNoAnswer(err)
        ? NO_ANSWER_MESSAGE
        : err?.response?.data?.message ??
          err?.response?.data?.error ??
          'Login failed. Please check your credentials.';
      setError({ field: fieldFor(msg), text: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPage
      footer={
        <AuthLink
          title="Forgot password?"
          onPress={() =>
            // Whatever they typed here carries over to the reset.
            navigation.navigate('ForgotPassword', {
              identifier: identifier.trim() || undefined,
            })
          }
        />
      }
    >
      <AuthHeading
        lead="Welcome"
        accent="back"
        sub="Enter your admission number or username and password to log in to your SuperLMS account."
      />

      <AuthField
        label="Admission Number or Username"
        placeholder="2026DMO650015 or meera@tds"
        value={identifier}
        onChangeText={t => {
          setIdentifier(t);
          if (error?.field === 'identifier') setError(null);
        }}
        error={error?.field === 'identifier' ? error.text : undefined}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />

      <AuthField
        ref={passwordRef}
        label="Password"
        placeholder="Enter your password"
        secure
        value={password}
        onChangeText={t => {
          setPassword(t);
          if (error?.field === 'password') setError(null);
        }}
        error={error?.field === 'password' ? error.text : undefined}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="go"
        onSubmitEditing={() => {
          if (canSubmit) handleLogin();
        }}
      />

      <View style={styles.beforeButton} />
      <AuthButton title="Continue" onPress={handleLogin} disabled={!canSubmit} loading={loading} />
    </AuthPage>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  beforeButton: { height: 8 },
});
