import React, { useState } from 'react';
import { Text, StyleSheet } from 'react-native';
import { haptics } from '../../../shared/haptics';
import { useAuth } from '../../../context/AuthContext';
import api from '../../../core/api/client';
import { useToast } from '../../../shared/context/ToastContext';
import { colors } from '../../../shared/theme';
import Button from '../../../shared/components/Button';
import TextField from '../../../shared/components/TextField';
import Screen from '../../../shared/components/Screen';
import Mascot from '../../../shared/components/Mascot';
import { Muted, Title } from '../../../shared/components/ui';

export default function SetPasswordScreen() {
  const { clearMustChangePassword } = useAuth();
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSetPassword() {
    setError('');
    if (!currentPassword || !newPassword) {
      haptics.error();
      setError('All fields are required');
      return;
    }
    if (newPassword.length < 6) {
      haptics.error();
      setError('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      haptics.error();
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      clearMustChangePassword();
      haptics.success();
      toast.show({ type: 'success', title: 'Password set successfully' });
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to set password';
      haptics.error();
      setError(msg.replace('Exception: ', ''));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen footer={<Button title="Set password" onPress={handleSetPassword} loading={loading} />}>
      <Title style={{ marginTop: 30 }}>Set your password</Title>
      <Muted>Needed before your first trip.</Muted>
      <TextField label="Temporary password" password value={currentPassword} onChangeText={setCurrentPassword} />
      <TextField label="New password" password value={newPassword} onChangeText={setNewPassword} placeholder="At least 6 characters" />
      <TextField label="Type it again" password value={confirmPassword} onChangeText={setConfirmPassword} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Mascot mood="calm" height={130} style={styles.mascot} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { fontFamily: 'IBMPlexSans_400Regular', color: colors.danger, fontSize: 13, marginTop: 16 },
  mascot: { alignSelf: 'center', marginTop: 'auto' },
});
