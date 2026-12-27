import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { shrinkPhoto, UPLOAD_TIMEOUT_MS } from '../../../core/utils/photo';
import api from '../../../core/api/client';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import TextField, { fieldLabel } from '../../../shared/components/TextField';
import { Chips, Link, Muted, Notice } from '../../../shared/components/ui';
import { useToast } from '../../../shared/context/ToastContext';
import { haptics } from '../../../shared/haptics';
import { radius } from '../../../shared/theme';
import type { RootStackParamList } from '../../../navigation/types';
import { useTrip } from '../../trips/TripContext';

// Keys must be values of the backend's ExpenseCategory.
const CATEGORIES = [
  { key: 'PETROL', label: 'Petrol' }, { key: 'MAINTENANCE', label: 'Maintenance' },
  { key: 'PARKING', label: 'Parking' }, { key: 'TOLL', label: 'Toll' }, { key: 'OTHER', label: 'Other' },
];
// The office needs a bill for these; "Other" can go without one. Matches the server.
const NEEDS_RECEIPT = ['PETROL', 'MAINTENANCE', 'PARKING', 'TOLL'];

// Today on the phone on the phone. toISOString() is UTC, which is yesterday before 5.30am in Sri Lanka.
function localDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Every expense belongs to a trip: the one asked for, or else the current one. */
export default function CreateExpenseScreen() {
  const asked = useRoute<RouteProp<RootStackParamList, 'CreateExpense'>>().params?.tripId;
  const navigation = useNavigation();
  const toast = useToast();
  const { trip, refresh } = useTrip();
  const tripId = asked ?? trip?.id;
  const [category, setCategory] = useState('PETROL');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [litres, setLitres] = useState('');
  const [receipt, setReceipt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const mustHaveReceipt = NEEDS_RECEIPT.includes(category);

  async function takeReceipt() {
    const allowed = await ImagePicker.requestCameraPermissionsAsync();
    if (!allowed.granted) {
      toast.show({ type: 'error', title: 'Allow the camera, or choose from the gallery' });
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 1 });
    if (!result.canceled && result.assets[0]) setReceipt(await shrinkPhoto(result.assets[0]));
  }

  async function pickReceipt() {
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 1 });
    if (!result.canceled && result.assets[0]) setReceipt(await shrinkPhoto(result.assets[0]));
  }

  async function submit() {
    const value = Number(amount.replace(/,/g, ''));
    if (!(value > 0)) {
      haptics.error();
      return toast.show({ type: 'error', title: 'Enter an amount' });
    }
    if (!description.trim()) {
      haptics.error();
      return toast.show({ type: 'error', title: 'Say what it was for' });
    }
    if (mustHaveReceipt && !receipt) {
      haptics.error();
      return toast.show({ type: 'error', title: 'Add a photo of the receipt' });
    }

    setLoading(true);
    try {
      const form = new FormData();
      // The server only reads this part if it is labelled as JSON. React Native does that for
      // a { string, type } part; a plain string is rejected with 415.
      form.append('expense', {
        string: JSON.stringify({ category, amount: value, description: description.trim(), dateIncurred: localDate(new Date()),
          ...(category === 'PETROL' && Number(litres) > 0 ? { litres: Number(litres) } : {}) }),
        type: 'application/json',
      } as any);
      if (receipt) form.append('receipt', { uri: receipt, type: 'image/jpeg', name: 'receipt.jpg' } as any);

      await api.post(`/driver/trips/${tripId}/expenses`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: UPLOAD_TIMEOUT_MS,
      });
      haptics.success();
      toast.show({ type: 'success', title: 'Expense saved' });
      refresh();
      navigation.goBack();
    } catch (err: any) {
      haptics.error();
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Could not save the expense' });
    } finally {
      setLoading(false);
    }
  }

  if (!tripId) {
    return (
      <Screen back="Trip expense">
        <Notice mood="calm" title="No trip right now" sub="Expenses are added to a trip." />
      </Screen>
    );
  }

  return (
    <Screen back="Trip expense" footer={<Button title="Save to trip" onPress={submit} loading={loading} disabled={mustHaveReceipt && !receipt} />}>
      {trip?.id === tripId && <Muted>For {trip.name}</Muted>}
      <TextField label="Amount (LKR)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" />
      <Text style={fieldLabel}>Type</Text>
      <Chips options={CATEGORIES} value={category} onChange={setCategory} />
      <TextField label="What was it for?" value={description} onChangeText={setDescription} />
      {category === 'PETROL' && (
        <TextField label="Litres (optional)" value={litres} onChangeText={setLitres} keyboardType="decimal-pad" />
      )}

      <Text style={fieldLabel}>{mustHaveReceipt ? 'Receipt photo' : 'Receipt photo (optional)'}</Text>
      {receipt ? (
        <View>
          <Image source={{ uri: receipt }} style={styles.receipt} />
          <Link title="Remove" onPress={() => setReceipt(null)} />
        </View>
      ) : (
        <>
          <Button variant="quiet" icon="camera-outline" title="Take a photo" onPress={takeReceipt} />
          <Link title="Choose from gallery" onPress={pickReceipt} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  receipt: { width: '100%', height: 150, borderRadius: radius },
});
