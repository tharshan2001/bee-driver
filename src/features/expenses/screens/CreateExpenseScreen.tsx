import React, { useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import api from '../../../core/api/client';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import TextField, { fieldLabel } from '../../../shared/components/TextField';
import Touchable from '../../../shared/components/Touchable';
import { Chips, Link } from '../../../shared/components/ui';
import { useToast } from '../../../shared/context/ToastContext';
import { haptics } from '../../../shared/haptics';
import { formatDate } from '../../../core/utils/helpers';
import { colors, fonts, radius } from '../../../shared/theme';
import type { RootStackParamList } from '../../../navigation/types';
import { useTrip } from '../../trips/TripContext';

// Keys must be values of the backend's ExpenseCategory.
const CATEGORIES = [
  { key: 'PETROL', label: 'Petrol' }, { key: 'MAINTENANCE', label: 'Maintenance' },
  { key: 'PARKING', label: 'Parking' }, { key: 'TOLL', label: 'Toll' }, { key: 'OTHER', label: 'Other' },
];

// The date as picked on the phone. toISOString() is UTC, which is yesterday before 5.30am in Sri Lanka.
function localDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** With a tripId it is saved to that trip; without, it is a stand-alone expense with its own date. */
export default function CreateExpenseScreen() {
  const tripId = useRoute<RouteProp<RootStackParamList, 'CreateExpense'>>().params?.tripId;
  const navigation = useNavigation();
  const toast = useToast();
  const { refresh } = useTrip();
  const [category, setCategory] = useState('PETROL');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function pickReceipt() {
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
    if (!result.canceled && result.assets[0]) setReceipt(result.assets[0].uri);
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

    setLoading(true);
    try {
      const form = new FormData();
      // The server only reads this part if it is labelled as JSON. React Native does that for
      // a { string, type } part; a plain string is rejected with 415.
      form.append('expense', {
        string: JSON.stringify({ category, amount: value, description: description.trim(), dateIncurred: localDate(date) }),
        type: 'application/json',
      } as any);
      if (receipt) form.append('receipt', { uri: receipt, type: 'image/jpeg', name: 'receipt.jpg' } as any);

      await api.post(tripId ? `/driver/trips/${tripId}/expenses` : '/driver/expenses', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      haptics.success();
      toast.show({ type: 'success', title: 'Expense saved' });
      if (tripId) refresh();
      navigation.goBack();
    } catch (err: any) {
      haptics.error();
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Could not save the expense' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen back={tripId ? 'Trip expense' : 'New expense'}
      footer={<Button title={tripId ? 'Save to trip' : 'Save expense'} onPress={submit} loading={loading} />}>
      <TextField label="Amount (LKR)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" />
      <Text style={fieldLabel}>Type</Text>
      <Chips options={CATEGORIES} value={category} onChange={setCategory} />
      <TextField label="What was it for?" value={description} onChangeText={setDescription} />

      {!tripId && (
        <View>
          <Text style={fieldLabel}>Date</Text>
          <Touchable style={styles.selector} onPress={() => setShowDatePicker(true)} accessibilityRole="button">
            <Text style={styles.selectorText}>{formatDate(date)}</Text>
          </Touchable>
          {showDatePicker && (
            <DateTimePicker value={date} mode="date" maximumDate={new Date()}
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(_event: unknown, selected?: Date) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (selected) setDate(selected);
              }} />
          )}
        </View>
      )}

      <Text style={fieldLabel}>Receipt photo (optional)</Text>
      {receipt ? (
        <View>
          <Image source={{ uri: receipt }} style={styles.receipt} />
          <Link title="Remove" onPress={() => setReceipt(null)} />
        </View>
      ) : (
        <Button variant="quiet" icon="image-outline" title="Add a photo" onPress={pickReceipt} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  selector: { minHeight: 56, justifyContent: 'center', backgroundColor: colors.surface, borderRadius: radius, paddingHorizontal: 18 },
  selectorText: { fontFamily: fonts.body, fontSize: 15, color: colors.textPrimary },
  receipt: { width: '100%', height: 150, borderRadius: radius },
});
