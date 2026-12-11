import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { colors, fonts } from '../shared/theme';

type Icon = keyof typeof Ionicons.glyphMap;

const ICONS: Record<string, [Icon, Icon]> = {
  Shop: ['storefront', 'storefront-outline'],
  Orders: ['receipt', 'receipt-outline'],
  Earnings: ['card', 'card-outline'],
  Profile: ['person', 'person-outline'],
};

/** A slim floating pill: the open tab is a yellow capsule with its name, the rest are plain icons. */
export default function SlimTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const move = reduceMotion ? undefined : LinearTransition.duration(220);

  return (
    <View style={[styles.wrap, { paddingBottom: insets.bottom + 12 }]} pointerEvents="box-none">
      <Animated.View style={styles.bar} layout={move}>
        {state.routes.map((route, i) => {
          const on = state.index === i;
          const [filled, outline] = ICONS[route.name];
          return (
            <Animated.View key={route.key} layout={move}>
              <Pressable
                style={[styles.item, on && styles.on]}
                onPress={() => {
                  const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!on && !event.defaultPrevented) navigation.navigate(route.name);
                }}
                accessibilityRole="tab" accessibilityLabel={route.name} accessibilityState={{ selected: on }}>
                <Ionicons name={on ? filled : outline} size={22} color={on ? colors.textPrimary : colors.textTertiary} />
                {on && (
                  <Animated.Text entering={reduceMotion ? undefined : FadeIn.duration(160)} style={styles.label}
                    numberOfLines={1} maxFontSizeMultiplier={1.2}>{route.name}</Animated.Text>
                )}
              </Pressable>
            </Animated.View>
          );
        })}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingTop: 6, backgroundColor: colors.background },
  bar: {
    flexDirection: 'row', alignItems: 'center', gap: 2, padding: 6, borderRadius: 34,
    backgroundColor: 'rgba(255,255,255,0.94)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.06)',
    boxShadow: '0px 10px 30px rgba(0,0,0,0.16)',
  },
  item: { height: 48, minWidth: 52, borderRadius: 24, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  on: { backgroundColor: colors.primary, paddingHorizontal: 20 },
  label: { fontFamily: fonts.title, fontSize: 14, color: colors.textPrimary },
});
