import React, { useRef, useState } from 'react';
import type { TextInput } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import TextField from '../../../shared/components/TextField';
import { useToast } from '../../../shared/context/ToastContext';
import { haptics } from '../../../shared/haptics';
import type { RootStackNav, RootStackParamList } from '../../../navigation/types';
import { useAgent } from '../AgentContext';
import { createCustomer } from '../api';

const EMPTY = { firstName: '', lastName: '', phoneNumber: '', street: '', city: '', district: '', postalCode: '' };

export default function NewCustomerScreen() {
  const navigation = useNavigation<RootStackNav>();
  const browsing = useRoute<RouteProp<RootStackParamList, 'NewCustomer'>>().params?.browsing;
  const toast = useToast();
  const { setCustomer } = useAgent();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const inputs = useRef<Partial<Record<keyof typeof EMPTY, TextInput | null>>>({});
  const field = (key: keyof typeof EMPTY) => {
    const order = Object.keys(EMPTY) as (keyof typeof EMPTY)[];
    const next = order[order.indexOf(key) + 1];
    return {
      value: form[key],
      onChangeText: (text: string) => setForm((f) => ({ ...f, [key]: text })),
      inputRef: (input: TextInput | null) => { inputs.current[key] = input; },
      returnKeyType: next ? 'next' as const : 'done' as const,
      submitBehavior: next ? 'submit' as const : 'blurAndSubmit' as const,
      onSubmitEditing: () => { if (next) inputs.current[next]?.focus(); },
    };
  };

  async function save() {
    const phoneNumber = form.phoneNumber.replace(/[\s-]/g, '').replace(/^(\+94|94)(?=\d{9}$)/, '0');
    const fail = (title: string) => { haptics.error(); toast.show({ type: 'error', title }); };
    if (!form.firstName.trim() || !form.lastName.trim()) return fail('Add the first and last name');
    if (!/^0\d{9}$/.test(phoneNumber)) return fail('The phone number needs 10 digits, starting with 0');

    if (!form.district.trim()) return fail('Add the district');

    setSaving(true);
    try {
      const customer = await createCustomer({
        firstName: form.firstName.trim(), lastName: form.lastName.trim(), phoneNumber,
        address: {
          street: form.street.trim(), city: form.city.trim(),
          district: form.district.trim(), postalCode: form.postalCode.trim(),
        },
      });
      if (browsing) {
        toast.show({ type: 'success', title: 'Customer saved' });
        navigation.goBack();
      } else {
        setCustomer(customer);
        navigation.replace('ReviewOrder');
      }
    } catch (err: any) {
      fail(err?.response?.data?.message || 'Could not save the customer');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen back="New customer" footer={<Button title={browsing ? 'Save customer' : 'Save and continue'} onPress={save} loading={saving} />}>
      <TextField label="First name" {...field('firstName')} />
      <TextField label="Last name" {...field('lastName')} />
      <TextField label="Phone number" keyboardType="phone-pad" {...field('phoneNumber')} />
      <TextField label="Street (optional)" {...field('street')} />
      <TextField label="City (optional)" {...field('city')} />
      <TextField label="District" {...field('district')} />
      <TextField label="Postal code (optional)" keyboardType="number-pad" {...field('postalCode')} />
    </Screen>
  );
}
