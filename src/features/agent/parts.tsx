/** Pieces only the agent's screens use. */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';
import Touchable from '../../shared/components/Touchable';
import { useToast } from '../../shared/context/ToastContext';
import { onLiveChange } from '../../core/live';
import { colors, fonts, radius, type, figures } from '../../shared/theme';
import type { Product } from './api';
import type { Stage } from './format';

/** Loads on every visit, keeps the old data on screen while it does. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(load);
  latest.current = load;

  const run = useCallback(async () => {
    try {
      setData(await latest.current());
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Check your connection and try again');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { run(); }, [run]));
  useEffect(() => onLiveChange(run), [run]);
  const refresh = useCallback(() => { setRefreshing(true); run(); }, [run]);
  return { data, error, refreshing, refresh, reload: run };
}

export function ProductImage({ product, size }: { product: Pick<Product, 'imageUrls'>; size?: number }) {
  const uri = product.imageUrls?.[0];
  return (
    <View style={[styles.picture, size ? { width: size, height: size, borderRadius: 14 } : styles.square]}>
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" resizeMethod="resize" />
        : <Ionicons name="cube-outline" size={size ? 24 : 40} color={colors.textTertiary} />}
    </View>
  );
}

/** − n + */
export function Stepper({ qty, onChange, name, max }: {
  qty: number; onChange: (n: number) => void; name: string; max?: number;
}) {
  const toast = useToast();
  const full = max !== undefined && qty >= max;
  const button = (icon: 'remove' | 'trash-outline' | 'add', press: () => void, label: string, dim?: boolean) => (
    <Touchable style={styles.step} onPress={press} accessibilityRole="button" accessibilityLabel={label}>
      <Ionicons name={icon} size={18} color={colors.textPrimary} style={dim && { opacity: 0.4 }} />
    </Touchable>
  );
  return (
    <View style={styles.stepper}>
      {button(qty === 1 ? 'trash-outline' : 'remove', () => onChange(qty - 1), qty === 1 ? `Remove ${name}` : `One less ${name}`)}
      <Text style={styles.qty}>{qty}</Text>
      {button('add', () => (full ? toast.show({ type: 'info', title: `Only ${max} in stock` }) : onChange(qty + 1)), `One more ${name}`, full)}
    </View>
  );
}

const TONES = {
  ok: [colors.successTint, colors.success],
  bad: [colors.dangerTint, colors.danger],
  busy: [colors.primaryTint, colors.primaryText],
  plain: [colors.surface, colors.textSecondary],
} as const;

export function Pill({ stage }: { stage: Stage }) {
  const [backgroundColor, color] = TONES[stage.tone];
  return <Text style={[styles.pill, { backgroundColor, color }]}>{stage.label}</Text>;
}

/** The stage as one coloured word: lighter than a pill, for long lists. */
export function Status({ stage }: { stage: Stage }) {
  const [, color] = TONES[stage.tone];
  return <Text style={{ fontFamily: fonts.medium, ...type.caption, color }}>{stage.label}</Text>;
}

/** The office's message, running across the screen. Nothing to say, nothing shown. */
export function Ticker({ message }: { message?: string }) {
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);

  useEffect(() => {
    if (!width || reduceMotion) return;
    x.value = 0;
    x.value = withRepeat(withTiming(-width, { duration: width * 22, easing: Easing.linear }), -1);
    return () => cancelAnimation(x);
  }, [width, reduceMotion, x]);

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  if (!message) return null;
  if (reduceMotion) return <Text style={[styles.ticker, styles.tickerText]}>{message}</Text>;

  const copy = (
    <Text style={[styles.tickerText, styles.tickerCopy]} numberOfLines={1}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>{message}</Text>
  );
  return (
    <View style={styles.ticker} accessible accessibilityLabel={message}>
      <Animated.View style={[styles.track, slide]}>{copy}{copy}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  picture: { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  square: { width: '100%', aspectRatio: 1, borderRadius: radius },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 24 },
  step: { width: 46, height: 48, alignItems: 'center', justifyContent: 'center' },
  qty: { fontFamily: fonts.medium, ...type.body, ...figures, minWidth: 22, textAlign: 'center', color: colors.textPrimary },
  pill: {
    fontFamily: fonts.medium, ...type.caption, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4,
    overflow: 'hidden',
  },
  ticker: {
    backgroundColor: colors.primaryTint, borderRadius: radius, paddingVertical: 10, paddingHorizontal: 14,
    overflow: 'hidden', marginBottom: 12,
  },
  track: { flexDirection: 'row', width: 6000 },
  tickerCopy: { paddingRight: 48 },
  tickerText: { fontFamily: fonts.body, ...type.body, color: colors.textPrimary },
});
