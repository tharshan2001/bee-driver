import React, { useState } from 'react';
import { Alert } from 'react-native';
import { haptics } from '../../../shared/haptics';
import { useNavigation } from '@react-navigation/native';
import api from '../../../core/api/client';
import { useToast } from '../../../shared/context/ToastContext';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import TextField from '../../../shared/components/TextField';

export default function ChangePasswordScreen() {
  const navigation = useNavigation();
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleChange() {
    if (!currentPassword || !newPassword) { haptics.error(); return toast.show({ type: 'error', title: 'All fields required' }); }
    if (newPassword.length < 6) { haptics.error(); return toast.show({ type: 'error', title: 'New password min 6 characters' }); }
    if (newPassword !== confirmPassword) { haptics.error(); return toast.show({ type: 'error', title: 'Passwords do not match' }); }

    setLoading(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      haptics.success();
      toast.show({ type: 'success', title: 'Password changed successfully' });
      navigation.goBack();
    } catch (err: any) {
      haptics.error();
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Failed to change password' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen back="Change password" footer={<Button title="Change password" onPress={handleChange} loading={loading} />}>
      <TextField label="Current password" password value={currentPassword} onChangeText={setCurrentPassword} />
      <TextField label="New password" password value={newPassword} onChangeText={setNewPassword} placeholder="At least 6 characters" />
      <TextField label="Type it again" password value={confirmPassword} onChangeText={setConfirmPassword} />
    </Screen>
  );
}
