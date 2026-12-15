import { View, useWindowDimensions, StyleSheet } from 'react-native';
import React, { useState, useEffect } from 'react';
import { CommonActions, useNavigation, useRoute } from '@react-navigation/native';
import { verifyLoginOtp, resendLoginOtp, gotNoAnswer, NO_ANSWER_MESSAGE } from '../../api/authApi';
import {
  AuthPage,
  AuthHeading,
  AuthButton,
  AuthLink,
  AuthError,
  OtpBoxes,
  ResendLine,
  sentToLine,
  FORM_SIDE,
} from './authLook';

type Params = {
  email: string;
  /** The WhatsApp the code also went to, half hidden, if any. */
  mobile?: string | null;
  userId: number;
  // This sign-in's code request — only its own code is accepted.
  otpToken: string;
  resendIn?: number;
};

// School-admin sign-in code, as on the web admin login: the password has
// cleared and a code has gone by email and WhatsApp, but there is no session
// until the code is right — the server issues it then. In the website's look
// (./authLook).
const LoginOtpScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { email, mobile, userId, otpToken, resendIn } = route.params as Params;

  const { width: windowWidth } = useWindowDimensions();
  const rowWidth = windowWidth - FORM_SIDE * 2;

  const [otp, setOtp] = useState('');
  const [timer, setTimer] = useState(resendIn ?? 120);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Red boxes after a wrong code, until a digit is typed again.
  const [codeBad, setCodeBad] = useState(false);

  // Resend countdown.
  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => setTimer(prev => prev - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleVerify = async () => {
    setLoading(true);
    setError('');
    try {
      // Right code: the session is saved and the admin dashboard opens.
      await verifyLoginOtp(userId, otpToken, otp);
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'AdminDashboard' }],
        }),
      );
    } catch (e: any) {
      // No answer says nothing about the code: the boxes stay as they are.
      if (gotNoAnswer(e)) {
        setError(NO_ANSWER_MESSAGE);
        return;
      }
      setCodeBad(true);
      setError(e?.response?.data?.message ?? e?.message ?? 'Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const res = await resendLoginOtp(userId, otpToken);
      setTimer(res.resendIn);
      setError('');
      setCodeBad(false);
    } catch (e: any) {
      const msg = gotNoAnswer(e)
        ? NO_ANSWER_MESSAGE
        : e?.response?.data?.message ?? e?.message ?? 'Failed to resend OTP.';
      // The backend throttles OTP requests; sync our countdown to it.
      const waitMatch = String(msg).match(/(\d+)\s*second/i);
      if (waitMatch) {
        setTimer(parseInt(waitMatch[1], 10));
      }
      setError(msg);
    }
  };

  return (
    <AuthPage
      onBack={() => navigation.goBack()}
      footer={<AuthLink title="Back to login" onPress={() => navigation.goBack()} />}
    >
      <AuthHeading
        lead="Verify"
        accent="OTP"
        sub={`Enter the code sent to ${sentToLine(email, mobile)}.`}
      />

      <OtpBoxes
        width={rowWidth}
        invalid={codeBad}
        onChange={text => {
          setOtp(text);
          setError('');
          setCodeBad(false);
        }}
      />
      <AuthError center>{error}</AuthError>
      {!!error && <View style={styles.gap} />}

      <AuthButton
        title="Verify & Continue"
        onPress={handleVerify}
        disabled={otp.length !== 6}
        loading={loading}
      />

      <ResendLine seconds={timer} onResend={handleResend} />
    </AuthPage>
  );
};

export default LoginOtpScreen;

const styles = StyleSheet.create({
  gap: { height: 14 },
});
