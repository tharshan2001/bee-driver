import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import TextField, { fieldLabel } from '../../../shared/components/TextField';
import { Card, Chips, Muted, Title } from '../../../shared/components/ui';
import { useToast } from '../../../shared/context/ToastContext';
import { haptics } from '../../../shared/haptics';
import { colors, fonts, type, figures } from '../../../shared/theme';
import type { RootStackNav } from '../../../navigation/types';
import { useAgent } from '../AgentContext';
import { placeOrder, previewOrder, type Payment, type Preview } from '../api';
import { lkr } from '../format';

export default function ReviewScreen() {
  const navigation = useNavigation<RootStackNav>();
  const toast = useToast();
  const { products, cart, customer, clearCart, reload } = useAgent();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [problem, setProblem] = useState('');
  const [payment, setPayment] = useState<Payment>('COD');
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);
  const phone = customer?.phoneNumber;

  // The server prices the order, so the total shown is the one that will be charged.
  useEffect(() => {
    if (!phone || products.length === 0) return;
    let current = true;
    setPreview(null);
    setProblem('');
    previewOrder(cart, products, phone)
      .then((p) => { if (current) setPreview(p); })
      .catch((err) => { if (current) setProblem(err?.response?.data?.message || 'Could not price this order'); });
    return () => { current = false; };
  }, [cart, products, phone]);

  if (!customer || products.length === 0) return <Screen back="Check order"><Muted>Nothing to order.</Muted></Screen>;

  const short = preview?.shortages.map((s) => `${s.productName}: only ${s.available} left`).join('\n');

  async function place() {
    setPlacing(true);
    try {
      const order = await placeOrder(cart, products, customer!.phoneNumber, payment, notes);
      haptics.confirm();
      navigation.reset({
        index: 1,
        routes: [{ name: 'MainTabs' }, {
          name: 'OrderPlaced',
          params: { id: order.id, number: order.orderNumber, customer: `${customer!.firstName} ${customer!.lastName}` },
        }],
      });
      clearCart();
      reload(); // stock has moved
    } catch (err: any) {
      haptics.error();
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Could not place the order' });
      setPlacing(false);
    }
  }

  return (
    <Screen back="Check order"
      footer={<Button title="Place order" onPress={place} loading={placing} disabled={!preview || !!short} />}>
      <Card style={{ marginTop: 0 }}>
        <Title size={type.heading.fontSize}>{customer.firstName} {customer.lastName}</Title>
        <Muted>{[customer.phoneNumber, customer.address?.city].filter(Boolean).join(' · ')}</Muted>
      </Card>
      <Card>
        {products.map((p) => <Text key={p.id} style={styles.line}>{p.name} × {cart[p.id]}</Text>)}
        <View style={styles.total}>
          <Muted>Total</Muted>
          <Title size={type.amount.fontSize} style={figures}>{preview ? lkr(preview.total) : '…'}</Title>
        </View>
      </Card>
      {!!(short || problem) && <Text style={styles.problem}>{short || problem}</Text>}
      <Text style={fieldLabel}>Payment</Text>
      <Chips<Payment> value={payment} onChange={setPayment}
        options={[{ key: 'COD', label: 'Cash on delivery' }, { key: 'CREDIT', label: 'Credit' }]} />
      <TextField label="Note for delivery (optional)" value={notes} onChangeText={setNotes} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: { fontFamily: fonts.body, ...type.body, color: colors.textPrimary, paddingVertical: 3 },
  total: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  problem: { fontFamily: fonts.body, ...type.body, color: colors.danger, marginTop: 10 },
});
