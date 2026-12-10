import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { haptics } from '../../../shared/haptics';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import type { RootStackNav } from '../../../navigation/types';
import { useToast } from '../../../shared/context/ToastContext';
import Mascot from '../../../shared/components/Mascot';
import Screen from '../../../shared/components/Screen';
import { Link, Title } from '../../../shared/components/ui';
import Button from '../../../shared/components/Button';
import TextField from '../../../shared/components/TextField';
import { useKeyboardHeight } from '../../../shared/useKeyboardHeight';

export default function LoginScreen() {
  const navigation = useNavigation<RootStackNav>();
  const toast = useToast();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [typingPassword, setTypingPassword] = useState(false);
  // The screen draws behind the keyboard, so make room for it ourselves.
  const keyboard = useKeyboardHeight();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  function validate() {
    const errs: typeof errors = {};
    if (!email.trim()) errs.email = 'Email is required';
    else if (!/^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/.test(email.trim()))
      errs.email = 'Invalid email format';
    if (!password) errs.password = 'Password is required';
    else if (password.length < 6) errs.password = 'Min 6 characters';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleLogin() {
    if (!validate()) return;
    setLoading(true);
    try {
      await login(email.trim(), password);
      haptics.confirm();
    } catch (err: any) {
      let msg: string = err?.response?.data?.message || err?.message || 'Login failed';
      if (msg.startsWith('Invalid role for login')) msg = "This account can't use eBee Go.";
      haptics.error();
      toast.show({ type: 'error', title: msg.replace('Exception: ', '') });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen footer={<Button title="Sign in" onPress={handleLogin} loading={loading} />} contentStyle={styles.content}>
      {/* Eyelids down while a hidden password is being typed. */}
      <Mascot mood="wave" height={keyboard ? 90 : 170} eyesClosed={typingPassword && !showPassword} style={styles.mascot} />
      <Title>Sign in</Title>
      <TextField label="Email" value={email} onChangeText={setEmail} error={errors.email}
        keyboardType="email-address" autoCapitalize="none" placeholder="name@example.com" />
      <TextField label="Password" password value={password} onChangeText={setPassword} error={errors.password}
        onRevealChange={setShowPassword} onFocus={() => setTypingPassword(true)} onBlur={() => setTypingPassword(false)}
        placeholder="Password" />
      <Link title="Forgot password?" onPress={() => navigation.navigate('ForgotPassword')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'center' },
  mascot: { alignSelf: 'center', marginBottom: 14 },
});
