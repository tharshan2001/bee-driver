import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Screen from '../../../shared/components/Screen';
import Touchable from '../../../shared/components/Touchable';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import { Muted, Notice } from '../../../shared/components/ui';
import { colors, fonts, gutter, radius, type, figures } from '../../../shared/theme';
import type { RootStackNav } from '../../../navigation/types';
import { fetchOrders, type Order } from '../api';
import { lkr, stageOf } from '../format';
import { Status, useLoad } from '../parts';
import { useHideOnScroll } from '../useHideOnScroll';

const STEP = 30;

/** "Dec 11", with the year only when it is not this one. */
function shortDate(date: string) {
  const d = new Date(date);
  const same = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(same ? {} : { year: 'numeric' }) });
}

export default function OrdersScreen() {
  const navigation = useNavigation<RootStackNav>();
  const { data, error, refreshing, refresh, reload } = useLoad(fetchOrders);
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(STEP);
  // The title and search lie over the list and slide away whole, as in the shop.
  const [headerHeight, setHeaderHeight] = useState(0);
  const { hidden, onScroll, show } = useHideOnScroll(headerHeight);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: -hidden.value * headerHeight }] }), [headerHeight]);
  useEffect(show, [search, show]);
  const more = useCallback(() => setShown((n) => n + STEP), []);

  if (!data) return error ? <ErrorScreen message={error} onRetry={reload} /> : <LoadingScreen />;

  const words = search.trim().toLowerCase();
  const found = data.filter((o) => `${o.customerName ?? ''} ${o.orderNumber} ${o.customerPhone ?? ''}`.toLowerCase().includes(words));

  return (
    <Screen tab scroll={false} contentStyle={styles.screen}>
      <Animated.FlatList key={words} data={found.slice(0, shown)} keyExtractor={(o: Order) => o.id}
        renderItem={({ item: o }: { item: Order }) => (
          <Touchable style={styles.row} onPress={() => navigation.navigate('AgentOrder', { orderId: o.id })}
            accessibilityRole="button">
            <View style={styles.icon}>
              <Ionicons name="cube-outline" size={22} color={colors.textSecondary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Status stage={stageOf(o)} />
              <Text style={styles.name} numberOfLines={1}>{o.customerName || 'Walk-in'}</Text>
              <Muted style={type.caption}>{shortDate(o.createdAt)}</Muted>
            </View>
            <Text style={styles.amount}>{lkr(o.totalAmount)}</Text>
          </Touchable>
        )}
        onScroll={onScroll} scrollEventThrottle={16} onEndReached={more} onEndReachedThreshold={1.5}
        showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.list, { paddingTop: headerHeight }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} progressViewOffset={headerHeight} />}
        ListEmptyComponent={data.length === 0
          ? <Notice mood="calm" title="No orders yet" sub="Orders you place show here." />
          : <Muted style={{ marginTop: 12 }}>No orders found.</Muted>} />

      <Animated.View style={[styles.header, slide]} onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>
        {data.length > 0 && (
          <View style={styles.search}>
            <Ionicons name="search" size={20} color={colors.textSecondary} />
            <TextInput style={styles.input} value={search} onChangeText={setSearch}
              placeholder="Name, phone or order number" placeholderTextColor={colors.textTertiary}
              accessibilityLabel="Search orders" />
            {!!search && (
              <Touchable style={styles.clear} onPress={() => setSearch('')} accessibilityRole="button" accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
              </Touchable>
            )}
          </View>
        )}
        <View style={{ height: 8 }} />
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, overflow: 'hidden' },
  list: { flexGrow: 1, paddingHorizontal: gutter, paddingBottom: 12 },
  header: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.background, paddingHorizontal: gutter, paddingTop: 12 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, borderRadius: radius,
    backgroundColor: colors.surface, paddingHorizontal: 16,
  },
  input: { flex: 1, fontFamily: fonts.body, fontSize: type.body.fontSize, color: colors.textPrimary },
  clear: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 88, paddingVertical: 10 },
  icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  amount: { fontFamily: fonts.medium, ...type.body, ...figures, color: colors.textPrimary },
  name: { fontFamily: fonts.medium, ...type.body, color: colors.textPrimary },
});
