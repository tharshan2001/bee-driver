import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { haptics } from '../../../shared/haptics';
import { useNavigation } from '@react-navigation/native';
import api from '../../../core/api/client';
import { useToast } from '../../../shared/context/ToastContext';
import { colors } from '../../../shared/theme';
import Button from '../../../shared/components/Button';
import TextField from '../../../shared/components/TextField';
import Screen from '../../../shared/components/Screen';
import Mascot from '../../../shared/components/Mascot';
import { Link, Muted, Segments, Title } from '../../../shared/components/ui';

type Step = 'email' | 'otp' | 'reset';

export default function ForgotPasswordScreen() {
  const navigation = useNavigation();
  const toast = useToast();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validateEmail() {
    const errs: Record<string, string> = {};
    if (!email.trim()) errs.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) errs.email = 'Invalid email';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function validateOtp() {
    const errs: Record<string, string> = {};
    if (!otp.trim()) errs.otp = 'Enter the code';
    else if (!/^\d{6}$/.test(otp.trim())) errs.otp = 'The code has 6 digits';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function validatePassword() {
    const errs: Record<string, string> = {};
    if (!newPassword) errs.password = 'New password is required';
    else if (newPassword.length < 8) errs.password = 'Min 8 characters';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])/.test(newPassword)) {
      errs.password = 'Uppercase, lowercase, digit & special char';
    }
    if (newPassword !== confirmPassword) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSendOtp() {
    if (!validateEmail()) return;
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email: email.trim() });
      haptics.confirm();
      toast.show({ type: 'info', title: 'Code sent', message: 'Check your email and phone.' });
      setStep('otp');
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Could not send the code';
      haptics.error();
      toast.show({ type: 'error', title: msg });
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    if (!validateOtp()) return;
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', { email: email.trim(), otp: otp.trim() });
      const token = res.data?.data?.resetToken;
      if (!token) throw new Error('No reset token received');
      setResetToken(token);
      haptics.confirm();
      toast.show({ type: 'success', title: 'Verified', message: 'Create your new password.' });
      setStep('reset');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'That code is not right';
      haptics.error();
      toast.show({ type: 'error', title: msg });
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword() {
    if (!validatePassword()) return;
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { resetToken, newPassword });
      haptics.success();
      toast.show({ type: 'success', title: 'Password reset', message: 'Please sign in.' });
      navigation.goBack();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to reset password';
      haptics.error();
      toast.show({ type: 'error', title: msg });
    } finally {
      setLoading(false);
    }
  }

  const steps = { email: 1, otp: 2, reset: 3 };
  const action = step === 'email'
    ? <Button title="Send code" onPress={handleSendOtp} loading={loading} />
    : step === 'otp'
      ? <Button title="Verify code" onPress={handleVerifyOtp} loading={loading} />
      : <Button title="Save password" onPress={handleResetPassword} loading={loading} />;

  return (
    <Screen back="Reset password" footer={action}>
      <View style={styles.steps}><Segments done={steps[step]} total={3} track={colors.separator} /></View>
      {step === 'email' && (
        <>
          <Title>Your email</Title>
          <Muted>We send a 6-digit code.</Muted>
          <TextField label="Email" value={email} onChangeText={setEmail} error={errors.email}
            keyboardType="email-address" autoCapitalize="none" placeholder="name@example.com" />
        </>
      )}
      {step === 'otp' && (
        <>
          <Title>Enter the code</Title>
          <Muted style={{ marginBottom: 20 }}>Sent to your email and phone.</Muted>
          <CodeInput value={otp} onChange={setOtp} error={!!errors.otp} />
          {errors.otp && <Text style={styles.errorText}>{errors.otp}</Text>}
          <Link title="Use a different email" onPress={() => setStep('email')} />
        </>
      )}
      {step === 'reset' && (
        <>
          <Title>New password</Title>
          <Muted>8 or more, with upper, lower, number and symbol.</Muted>
          <TextField label="New password" password value={newPassword} onChangeText={setNewPassword} error={errors.password} />
          <TextField label="Type it again" password value={confirmPassword} onChangeText={setConfirmPassword} error={errors.confirm} />
        </>
      )}
      <Mascot mood="calm" height={130} style={styles.mascot} />
    </Screen>
  );
}

/** Six boxes showing what is typed into one hidden number field. */
function CodeInput({ value, onChange, error }: { value: string; onChange: (v: string) => void; error: boolean }) {
  return (
    <View>
      <View style={styles.boxes}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <View key={i} style={[styles.codeBox, i === value.length && styles.codeBoxNext, error && styles.codeBoxError]}>
            <Text style={styles.codeDigit}>{value[i] ?? ''}</Text>
          </View>
        ))}
      </View>
      <TextInput
        style={styles.codeHidden}
        value={value}
        onChangeText={(v) => onChange(v.replace(/\D/g, ''))}
        keyboardType="number-pad"
        maxLength={6}
        caretHidden
        autoFocus
        textContentType="oneTimeCode"
        accessibilityLabel="Verification code"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { marginTop: 6, marginBottom: 20 },
  mascot: { alignSelf: 'center', marginTop: 'auto' },
  errorText: { fontFamily: 'IBMPlexSans_400Regular', color: colors.danger, fontSize: 12, marginTop: 4 },
  boxes: { flexDirection: 'row', gap: 8 },
  codeBox: { flex: 1, height: 56, borderRadius: 14, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  codeBoxNext: { borderWidth: 1.5, borderColor: colors.primaryDeep },
  codeBoxError: { borderWidth: 1, borderColor: colors.danger },
  codeDigit: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 22, color: colors.textPrimary },
  codeHidden: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0 },
});
