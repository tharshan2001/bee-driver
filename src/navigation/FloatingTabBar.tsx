import React, { useEffect, useState } from 'react';
import { LayoutRectangle, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { colors, fonts } from '../shared/theme';

type Icon = keyof typeof Ionicons.glyphMap;

const ICONS: Record<string, [Icon, Icon]> = {
  Home: ['home', 'home-outline'],
  Trip: ['cube', 'cube-outline'],
  Expenses: ['wallet', 'wallet-outline'],
  Alerts: ['notifications', 'notifications-outline'],
  Profile: ['person', 'person-outline'],
  Shop: ['storefront', 'storefront-outline'],
  Orders: ['receipt', 'receipt-outline'],
  Earnings: ['card', 'card-outline'],
};

/** A floating capsule. The yellow pill with the label slides to the open tab. */
export default function FloatingTabBar({ state, navigation, unread = 0 }: BottomTabBarProps & { unread?: number }) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [layouts, setLayouts] = useState<Record<number, LayoutRectangle>>({});
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const active = layouts[state.index];

  useEffect(() => {
    if (!active) return;
    const duration = reduceMotion || width.value === 0 ? 0 : 220;
    x.value = withTiming(active.x, { duration });
    width.value = withTiming(active.width, { duration });
  }, [active?.x, active?.width, reduceMotion, x, width]);

  const pill = useAnimatedStyle(() => ({ width: width.value, transform: [{ translateX: x.value }] }));

  return (
    <View style={[styles.wrap, { paddingBottom: insets.bottom + 12 }]}>
      <View style={styles.bar}>
        <Animated.View style={[styles.pill, pill]} />
        {state.routes.map((route, i) => {
          const on = state.index === i;
          const [filled, outline] = ICONS[route.name];
          return (
            <Pressable
              key={route.key}
              style={styles.item}
              onLayout={(e) => {
                const layout = e.nativeEvent.layout;
                setLayouts((prev) => ({ ...prev, [i]: layout }));
              }}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!on && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              accessibilityRole="tab"
              accessibilityLabel={route.name}
              accessibilityState={{ selected: on }}
            >
              <View>
                <Ionicons name={on ? filled : outline} size={23} color={on ? colors.textPrimary : colors.textTertiary} />
                {route.name === 'Alerts' && unread > 0 && !on && <View style={styles.dot} />}
              </View>
              <Text style={[styles.label, !on && styles.off]} numberOfLines={1} maxFontSizeMultiplier={1.2}>{route.name}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingTop: 6, backgroundColor: colors.background },
  bar: {
    flexDirection: 'row', gap: 4, padding: 6, borderRadius: 40, backgroundColor: colors.elevated,
    borderWidth: StyleSheet.hairlineWidth, borderColor: colors.separator, boxShadow: '0px 8px 28px rgba(0,0,0,0.14)',
  },
  pill: { position: 'absolute', top: 6, left: 0, height: 50, borderRadius: 30, backgroundColor: colors.primary },
  // Every tab is named, so five must fit a narrow phone.
  item: { alignItems: 'center', justifyContent: 'center', gap: 1, height: 50, minWidth: 66, paddingHorizontal: 4 },
  off: { color: colors.textTertiary },
  label: { fontFamily: fonts.medium, fontSize: 12, color: colors.textPrimary },
  dot: {
    position: 'absolute', right: -3, top: -1, width: 11, height: 11, borderRadius: 6,
    backgroundColor: colors.danger, borderWidth: 2, borderColor: colors.elevated,
  },
});
