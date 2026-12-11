import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import Mascot from '../../../shared/components/Mascot';
import { Link, Muted } from '../../../shared/components/ui';
import { useToast } from '../../../shared/context/ToastContext';
import { colors, fonts, type, figures } from '../../../shared/theme';
import type { RootStackNav, RootStackParamList } from '../../../navigation/types';
import { useAgent } from '../AgentContext';
import { lkr, percentOff, priceOf, stockOf } from '../format';
import { ProductImage, Stepper } from '../parts';

export default function ProductScreen() {
  const opened = useRoute<RouteProp<RootStackParamList, 'Product'>>().params.product;
  const navigation = useNavigation<RootStackNav>();
  const toast = useToast();
  const { products, cart, setQty } = useAgent();
  // The cart's copy is the fresher one.
  const product = products.find((p) => p.id === opened.id) ?? opened;

  const qty = cart[product.id] ?? 0;
  const stock = stockOf(product);
  const off = percentOff(product);
  const share = () => Linking.openURL(
    `https://wa.me/?text=${encodeURIComponent(`${product.name}\n${lkr(priceOf(product))}\nOrder through me, delivered to you.`)}`,
  ).catch(() => toast.show({ type: 'error', title: 'Could not open WhatsApp' }));

  const footer = stock === 0 ? <Button title="Out of stock" disabled onPress={() => {}} />
    : qty === 0 ? <Button title="Add to cart" onPress={() => setQty(product, 1)} />
      : (
        <View style={styles.footer}>
          <Stepper qty={qty} max={stock} name={product.name} onChange={(n) => setQty(product, n)} />
          <Button title="View cart" onPress={() => navigation.navigate('Cart')} style={{ flex: 1 }} />
        </View>
      );

  return (
    <Screen back="Product" footer={footer}>
      <ProductImage product={product} />
      <Text style={styles.name}>{product.name}</Text>
      <Text style={styles.price}>{lkr(priceOf(product))}{off > 0 && <Text>{'  '}<Text style={styles.was}>{lkr(product.price)}</Text></Text>}</Text>
      {stock !== undefined && <Muted>{stock === 0 ? 'Out of stock' : `${stock} in stock`}</Muted>}
      {stock === 0 && <Mascot mood="surprised" height={92} style={{ marginTop: 10 }} />}
      {!!product.description && <Text style={styles.description}>{product.description}</Text>}
      <Link title="Share on WhatsApp" icon="logo-whatsapp" onPress={share} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontFamily: fonts.medium, ...type.heading, color: colors.textPrimary, marginTop: 16 },
  price: { fontFamily: fonts.title, ...type.amount, ...figures, color: colors.textPrimary, marginTop: 6 },
  was: { fontFamily: fonts.body, ...type.body, color: colors.textTertiary, textDecorationLine: 'line-through' },
  description: { fontFamily: fonts.body, ...type.body, color: colors.textSecondary, marginVertical: 12 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
