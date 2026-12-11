import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useHideOnScroll } from '../useHideOnScroll';
import Screen from '../../../shared/components/Screen';
import Touchable from '../../../shared/components/Touchable';
import Logo from '../../../shared/components/Logo';
import { Link, Muted, Notice } from '../../../shared/components/ui';
import { colors, fonts, gutter, radius, type, figures } from '../../../shared/theme';
import type { RootStackNav } from '../../../navigation/types';
import { useAgent } from '../AgentContext';
import type { Product } from '../api';
import { shortName, useCategories, useProducts } from '../useCatalog';
import { lkr, percentOff, priceOf, stockOf } from '../format';
import { officeNotice } from '../notice';
import { ProductImage, Ticker } from '../parts';
import CartBar from './CartBar';

const ALL = 'All';
const OFFERS = 'Offers';

interface CardProps {
  product: Product;
  qty: number;
  setQty: (product: Product, qty: number) => void;
  onOpen: (product: Product, from: { x: number; y: number; w: number; h: number }) => void;
}

/** Redrawn only when its own product or quantity changes, so a tap does not redraw the list. */
const Card = memo(function Card({ product, qty, setQty, onOpen }: CardProps) {
  const picture = useRef<View>(null);
  const stock = stockOf(product);
  const off = percentOff(product);

  return (
    <View style={styles.card}>
      <View>
        <Touchable onPress={() => picture.current?.measureInWindow((x, y, w, h) => onOpen(product, { x, y, w, h }))}
          accessibilityRole="button" accessibilityLabel={product.name}>
          <View ref={picture} collapsable={false} style={stock === 0 && styles.out}><ProductImage product={product} /></View>
        </Touchable>
        {off > 0 && <Text style={styles.off}>−{off}%</Text>}
        {stock !== 0 && (
          <View style={styles.corner}>
            {qty > 0 ? (
              <Touchable style={[styles.add, styles.added]} onPress={() => setQty(product, 0)} accessibilityRole="button"
                accessibilityLabel={`${product.name} is in the cart. Remove`}>
                <Ionicons name="checkmark" size={18} color={colors.success} />
              </Touchable>
            ) : (
              <Touchable style={styles.add} onPress={() => setQty(product, 1)} accessibilityRole="button"
                accessibilityLabel={`Add ${product.name}`}>
                <Ionicons name="cart-outline" size={22} color={colors.textPrimary} />
              </Touchable>
            )}
          </View>
        )}
      </View>
      <Text style={styles.price}>{lkr(priceOf(product))}{off > 0 && <Text>{'  '}<Text style={styles.was}>{lkr(product.price)}</Text></Text>}</Text>
      <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
      {stock === 0 ? <Text style={[styles.small, styles.low]}>Out of stock</Text>
        : stock !== undefined && stock < 10 ? <Text style={[styles.small, styles.low]}>Only {stock} left</Text> : null}
    </View>
  );
});

export default function ShopScreen() {
  const navigation = useNavigation<RootStackNav>();
  const { version, unread, cart, setQty } = useAgent();
  const open = useCallback((product: Product, from: { x: number; y: number; w: number; h: number }) => navigation.navigate('Product', { product, from }), [navigation]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(ALL);
  const [refreshing, setRefreshing] = useState(false);
  // The header lies over the list and slides away whole.
  const [headerHeight, setHeaderHeight] = useState(0);
  const { hidden, onScroll, show } = useHideOnScroll(headerHeight);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: -hidden.value * headerHeight }] }), [headerHeight]);
  // A different list starts with the whole header.
  useEffect(show, [category, search, show]);

  const { categories, hasOffers } = useCategories(version);
  const offers = category === OFFERS;
  const { products, loading, error, stale, more, loadMore, refresh } = useProducts(
    { category: category === ALL || offers ? undefined : category, offers, search: search.trim() }, version,
  );
  const chips = [ALL, ...(hasOffers ? [OFFERS] : []), ...categories];

  async function pull() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  return (
    <Screen tab scroll={false} footer={<CartBar />} contentStyle={styles.screen}>
      {/* A new list for each choice, so that it starts at the top. */}
      <Animated.FlatList key={`${category}|${search.trim()}`} data={products} keyExtractor={(p: Product) => p.id}
        numColumns={2} extraData={cart}
        renderItem={({ item }: { item: Product }) => <Card product={item} qty={cart[item.id] ?? 0} setQty={setQty} onOpen={open} />}
        columnWrapperStyle={styles.row} onScroll={onScroll} scrollEventThrottle={16}
        onEndReached={loadMore} onEndReachedThreshold={2.5} initialNumToRender={8} windowSize={9}
        showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.list, { paddingTop: headerHeight + 24 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} progressViewOffset={headerHeight} />}
        ListEmptyComponent={loading ? <ActivityIndicator color={colors.textSecondary} style={styles.wait} />
          : error ? <Link title={`${error}. Try again`} icon="refresh" onPress={refresh} />
            : <Notice mood="thinking" height={130} title="" sub={search.trim() ? `No products match “${search.trim()}”.` : 'No products yet.'} />}
        ListFooterComponent={more ? <ActivityIndicator color={colors.textSecondary} style={styles.wait} />
          : error && products.length > 0 ? <Link title="Load more" icon="refresh" onPress={loadMore} /> : null} />

      <Animated.View style={[styles.header, slide]} onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>
        <View style={styles.top}>
          <View style={styles.head}>
            <Logo height={43} />
            <Touchable style={styles.bell} onPress={() => navigation.navigate('AgentAlerts')} accessibilityRole="button"
              accessibilityLabel={unread > 0 ? `Alerts, ${unread} new` : 'Alerts'}>
              <Ionicons name="notifications-outline" size={22} color={colors.textPrimary} />
              {unread > 0 && <View style={styles.dot} />}
            </Touchable>
          </View>
          <Ticker message={officeNotice} />
          {stale && <Muted style={styles.stale}>Offline. Prices and stock may be out of date.</Muted>}
          <View style={styles.search}>
            <Ionicons name="search" size={20} color={colors.textSecondary} />
            <TextInput style={styles.input} value={search} onChangeText={setSearch} placeholder="Search products"
              placeholderTextColor={colors.textTertiary} accessibilityLabel="Search products" />
            {!!search && (
              <Touchable style={styles.clear} onPress={() => setSearch('')} accessibilityRole="button" accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
              </Touchable>
            )}
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}
          keyboardShouldPersistTaps="handled">
          {chips.map((c) => (
            <Touchable key={c} style={[styles.chip, category === c && styles.chipOn]} hitSlop={{ top: 7, bottom: 7 }} onPress={() => setCategory(c)}
              accessibilityRole="tab" accessibilityLabel={c} accessibilityState={{ selected: category === c }}>
              <Text style={styles.chipText}>{shortName(c, categories)}</Text>
            </Touchable>
          ))}
        </ScrollView>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // The list and header reach the edges themselves; what slides up is cut off under the status bar.
  screen: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, overflow: 'hidden' },
  list: { flexGrow: 1, paddingHorizontal: gutter, paddingBottom: 12 },
  header: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.background },
  top: { paddingHorizontal: gutter, paddingTop: 12 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  bell: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', right: 12, top: 11, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, borderRadius: radius,
    backgroundColor: colors.surface, paddingHorizontal: 16,
  },
  input: { flex: 1, fontFamily: fonts.body, fontSize: type.body.fontSize, color: colors.textPrimary },
  chips: { gap: 8, paddingHorizontal: gutter, paddingVertical: 10 },
  chip: { height: 34, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 17, backgroundColor: colors.surface },
  chipOn: { backgroundColor: colors.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.textPrimary },
  row: { justifyContent: 'space-between', marginBottom: 18 },
  wait: { paddingVertical: 24 },
  card: { width: '48%' },
  out: { opacity: 0.45 },
  clear: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -14 },
  stale: { ...type.caption, marginBottom: 10 },
  off: {
    position: 'absolute', left: 10, top: 10, fontFamily: fonts.medium, ...type.caption, color: colors.danger,
    backgroundColor: colors.background, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden',
  },
  corner: { position: 'absolute', right: 8, bottom: 8 },
  add: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center',
    elevation: 3, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 4, shadowOffset: { width: 0, height: 1 },
  },
  added: { width: 34, height: 34, borderRadius: 17 },
  name: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textPrimary },
  price: { fontFamily: fonts.title, ...type.price, ...figures, marginTop: 8, color: colors.textPrimary },
  was: { fontFamily: fonts.body, ...type.caption, color: colors.textTertiary, textDecorationLine: 'line-through' },
  small: type.caption,
  low: { fontFamily: fonts.body, color: colors.danger },
});
