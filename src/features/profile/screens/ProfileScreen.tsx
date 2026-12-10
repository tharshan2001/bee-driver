import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import Touchable from '../../../shared/components/Touchable';
import { haptics } from '../../../shared/haptics';
import * as ImagePicker from 'expo-image-picker';
import api from '../../../core/api/client';
import type { DriverProfile } from '../../../core/api/types';
import { formatDate } from '../../../core/utils/helpers';
import { useToast } from '../../../shared/context/ToastContext';
import { colors } from '../../../shared/theme';
import TextField from '../../../shared/components/TextField';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import { Avatar, Row } from '../../../shared/components/ui';

export default function ProfileScreen() {
  const toast = useToast();
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [license, setLicense] = useState('');

  useEffect(() => {
    api.get('/driver/profile').then((res) => {
      if (res.data?.success && res.data?.data) {
        const p = res.data.data as DriverProfile;
        setProfile(p);
        setFirstName(p.firstName);
        setLastName(p.lastName);
        setPhone(p.phoneNumber || '');
        setLicense(p.licenseNumber || '');
      }
    }).catch((err: any) => {
      toast.show({ type: 'error', title: err?.message || 'Failed to load profile' });
    });
  }, []);

  async function saveProfile() {
    setSaving(true);
    // The server accepts 0XXXXXXXXX only: convert +94 / 94 numbers, and leave an empty phone out.
    const phoneNumber = phone.replace(/[\s-]/g, '').replace(/^(\+94|94)(?=\d{9}$)/, '0');
    try {
      await api.patch('/driver/profile', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phoneNumber: phoneNumber || undefined,
        licenseNumber: license.trim(),
      });
      if (phoneNumber) setPhone(phoneNumber);
      haptics.success();
      toast.show({ type: 'success', title: 'Profile updated' });
      setProfile((prev) => prev ? { ...prev, firstName: firstName.trim(), lastName: lastName.trim(), phoneNumber: phoneNumber || prev.phoneNumber, licenseNumber: license.trim() } : prev);
    } catch (err: any) {
      haptics.error();
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Failed to update' });
    } finally {
      setSaving(false);
    }
  }

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      try {
        const formData = new FormData();
        formData.append('photo', {
          uri: result.assets[0].uri,
          type: 'image/jpeg',
          name: 'avatar.jpg',
        } as any);
        await api.post('/driver/profile/photo', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        const res = await api.get('/driver/profile');
        if (res.data?.success && res.data?.data) {
          setProfile(res.data.data as DriverProfile);
        }
        haptics.success();
        toast.show({ type: 'success', title: 'Profile photo updated' });
      } catch (err: any) {
        haptics.error();
        toast.show({ type: 'error', title: err?.response?.data?.message || 'Failed to upload photo' });
      }
    }
  }

  if (!profile) return <LoadingScreen />;

  return (
    <Screen back="Edit profile" footer={<Button title="Save profile" onPress={saveProfile} loading={saving} />}>
      <Touchable style={styles.headerSection} onPress={pickPhoto} accessibilityRole="button" accessibilityLabel="Change photo">
        {profile.photoUrl
          ? <Image source={{ uri: profile.photoUrl }} style={styles.avatarImage} />
          : <Avatar initials={`${profile.firstName?.[0] ?? ''}${profile.lastName?.[0] ?? ''}`} />}
        <Text style={styles.link}>Change photo</Text>
      </Touchable>

      <TextField label="First name" value={firstName} onChangeText={setFirstName} />
      <TextField label="Last name" value={lastName} onChangeText={setLastName} />
      <TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <TextField label="Licence number" value={license} onChangeText={setLicense} />

      <View style={{ marginTop: 16 }}>
        <Row title="Email" sub={profile.email} last={!(profile.createdAt ?? profile.memberSince)} />
        {/* The server sends createdAt. */}
        {!!(profile.createdAt ?? profile.memberSince) && (
          <Row title="Member since" sub={formatDate((profile.createdAt ?? profile.memberSince)!)} last />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerSection: { alignItems: 'center', gap: 8, paddingVertical: 4 },
  avatarImage: { width: 72, height: 72, borderRadius: 36 },
  link: { fontFamily: 'IBMPlexSans_500Medium', fontSize: 15, color: colors.primaryText },
});
