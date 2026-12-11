import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import { Link, Muted, Notice, Title } from '../../../shared/components/ui';
import { colors, fonts, type, figures } from '../../../shared/theme';
import type { RootStackNav } from '../../../navigation/types';
import { useAgent } from '../AgentContext';
import type { Product } from '../api';
import { lkr, priceOf, stockOf } from '../format';
import { ProductImage, Stepper } from '../parts';

export default function CartScreen() {
  const navigation = useNavigation<RootStackNav>();
  const { products, cart, count, total, setQty, customer } = useAgent();
  const pick = () => navigation.navigate('PickCustomer');
  const [removed, setRemoved] = useState<Product | null>(null);

  function change(product: Product, qty: number) {
    if (qty === 0) setRemoved(product);
    setQty(product, qty);
  }

  return (
    <Screen back="Cart" footer={count === 0 ? null : !customer ? <Button title="Choose customer" onPress={pick} /> : (
      <>
        <Button title={`Order for ${customer.firstName}`} onPress={() => navigation.navigate('ReviewOrder')} />
        <Link title="Change customer" onPress={pick} />
      </>
    )}>
      {count === 0 && <Notice mood="sleepy" title="" sub="Your cart is empty." />}
      {products.map((p) => (
        <View key={p.id} style={styles.row}>
          <ProductImage product={p} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={2}>{p.name}</Text>
            <Text style={styles.price}>{lkr(priceOf(p) * cart[p.id])}</Text>
          </View>
          <Stepper qty={cart[p.id]} max={stockOf(p)} name={p.name} onChange={(n) => change(p, n)} />
        </View>
      ))}
      {removed && !cart[removed.id] && (
        <Link title={`Undo removing ${removed.name}`} icon="arrow-undo-outline" onPress={() => setQty(removed, 1)} />
      )}
      {count > 0 && (
        <View style={styles.total}>
          <Muted>Total</Muted>
          <Title size={type.amount.fontSize} style={figures}>{lkr(total)}</Title>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.separator },
  name: { fontFamily: fonts.body, ...type.body, color: colors.textPrimary },
  price: { fontFamily: fonts.title, ...type.price, ...figures, color: colors.textPrimary },
  total: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16 },
});
