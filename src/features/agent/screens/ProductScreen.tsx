import React, { useEffect, useRef } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Animated, {
  Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated';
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
  const { product: opened, from } = useRoute<RouteProp<RootStackParamList, 'Product'>>().params;
  const navigation = useNavigation<RootStackNav>();
  const toast = useToast();
  const { products, cart, setQty } = useAgent();
  // The cart's copy is the fresher one.
  const product = products.find((p) => p.id === opened.id) ?? opened;

  // The picture grows out of the card it was tapped on, and goes back into that same card.
  const reduceMotion = useReducedMotion();
  const animate = !!from && !reduceMotion;
  const picture = useRef<View>(null);
  const leaving = useRef(false);
  const progress = useSharedValue(animate ? 0 : 1);
  const shift = useSharedValue({ x: 0, y: 0, scale: 1, ready: animate ? 0 : 1 });

  const place = () => {
    if (!animate || !from) return;
    picture.current?.measureInWindow((x, y, w) => {
      if (!w || shift.value.ready) return;
      shift.value = { x: from.x + from.w / 2 - (x + w / 2), y: from.y + from.h / 2 - (y + w / 2), scale: from.w / w, ready: 1 };
      progress.value = withTiming(1, { duration: 340, easing: Easing.out(Easing.cubic) });
    });
  };

  useEffect(() => navigation.addListener('beforeRemove', (e) => {
    if (!animate || leaving.current) return;
    e.preventDefault();
    leaving.current = true;
    // The white behind fades away as the picture shrinks, so the shop shows through; then the screen closes.
    progress.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic) }, (done) => {
      if (done) runOnJS(navigation.dispatch)(e.data.action);
    });
  }), [animate, navigation, progress]);

  const flying = useAnimatedStyle(() => {
    const k = 1 - progress.value;
    const { x, y, scale, ready } = shift.value;
    return { opacity: ready, transform: [{ translateX: x * k }, { translateY: y * k }, { scale: 1 + (scale - 1) * k }] };
  });
  const veil = useAnimatedStyle(() => ({ opacity: animate ? progress.value : 1 }));
  const rest = useAnimatedStyle(() => ({ opacity: animate ? Math.max(0, progress.value * 1.6 - 0.6) : 1 }));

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
    <View style={{ flex: 1 }}>
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }, veil]} />
    <Screen bare chrome={veil} back="Product" footer={footer}>
      <Animated.View ref={picture} onLayout={place} style={animate ? flying : undefined}><ProductImage product={product} /></Animated.View>
      <Animated.View style={animate ? rest : undefined}>
      <Text style={styles.name}>{product.name}</Text>
      <Text style={styles.price}>{lkr(priceOf(product))}{off > 0 && <Text>{'  '}<Text style={styles.was}>{lkr(product.price)}</Text></Text>}</Text>
      {stock !== undefined && <Muted>{stock === 0 ? 'Out of stock' : `${stock} in stock`}</Muted>}
      {stock === 0 && <Mascot mood="surprised" height={92} style={{ marginTop: 10 }} />}
      {!!product.description && <Text style={styles.description}>{product.description}</Text>}
      <Link title="Share on WhatsApp" icon="logo-whatsapp" onPress={share} />
      </Animated.View>
    </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  name: { fontFamily: fonts.medium, ...type.heading, color: colors.textPrimary, marginTop: 16 },
  price: { fontFamily: fonts.title, ...type.amount, ...figures, color: colors.textPrimary, marginTop: 6 },
  was: { fontFamily: fonts.body, ...type.body, color: colors.textTertiary, textDecorationLine: 'line-through' },
  description: { fontFamily: fonts.body, ...type.body, color: colors.textSecondary, marginVertical: 12 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
