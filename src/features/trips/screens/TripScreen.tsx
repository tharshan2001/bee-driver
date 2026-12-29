import React, { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import Touchable from '../../../shared/components/Touchable';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import { Chips, Link, Muted, Title, Notice, Row } from '../../../shared/components/ui';
import { formatAmount } from '../../../core/utils/helpers';
import { colors, fonts, radius } from '../../../shared/theme';
import type { RootStackNav } from '../../../navigation/types';
import { splitAddress } from '../../deliveries/address';
import { useTrip } from '../TripContext';
import StartMeter, { needsStartMeter } from '../StartMeter';
import { owedBy, plural, statusOf, summarise, parcelOf } from '../summary';

/** The round itself: work through it, then finish it. */
export default function TripScreen() {
  const navigation = useNavigation<RootStackNav>();
  const { trip, deliveries, loading, error, refresh } = useTrip();
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  /** No filter shows the whole list. */
  const [filter, setFilter] = useState<'todo' | 'delivered' | 'failed' | null>(null);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  async function pull() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }
  const pulling = <RefreshControl refreshing={refreshing} onRefresh={pull} />;

  if (loading) return <LoadingScreen />;
  if (error && !trip) return <ErrorScreen message={error} onRetry={refresh} />;

  if (!trip) {
    return (
      <Screen tab refreshControl={pulling}>
        <Notice mood="sleepy" title="No trip yet" sub="The office will start your next one." />
      </Screen>
    );
  }

  if (needsStartMeter(trip)) {
    return <Screen tab refreshControl={pulling}><StartMeter /></Screen>;
  }

  const s = summarise(deliveries);
  const confirmed = trip.status === 'ADMIN_COMPLETED';
  // A confirmed trip can be finished even when no order is left on it.
  if (s.total === 0 && !confirmed) {
    return (
      <Screen tab refreshControl={pulling}>
        <Notice mood="calm" title="No orders yet" sub="The office adds them to your trip." />
      </Screen>
    );
  }
  if (s.nothingLoaded) {
    return (
      <Screen tab refreshControl={pulling}>
        <Notice mood="parcel" title="Nothing loaded yet" sub="Load up from Home to see your orders." />
      </Screen>
    );
  }

  const finished = s.left.length === 0 || confirmed;
  const open = (orderId: string) => navigation.navigate('DeliveryDetail', { orderId });
  // One list: what is still to do, then what is finished, each marked.
  const all = filter === 'todo' ? s.left : filter === 'delivered' ? s.delivered : filter === 'failed' ? s.failed
    : [...s.left, ...s.delivered, ...s.failed];
  // Looks in whatever someone might remember: the name, the road, the phone or the order number.
  const wanted = query.trim().toLowerCase();
  const found = wanted
    ? all.filter((d) => [d.customer.name, d.customer.address, d.customer.district, d.customer.phone, d.orderNumber]
      .some((v) => v?.toLowerCase().includes(wanted)))
    : all;

  return (
    <Screen tab refreshControl={pulling}
      footer={finished ? (
        <>
          {!confirmed && <Muted style={{ textAlign: 'center', marginBottom: 8 }}>Waiting for the office to confirm your trip.</Muted>}
          <Button title="Finish trip" disabled={!confirmed} onPress={() => navigation.navigate('FinishTrip')} />
        </>
      ) : null}
      header={<>
        <Title style={styles.title}>Trip</Title>
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={colors.textTertiary} />
          <TextInput style={styles.searchInput} value={query} onChangeText={setQuery} returnKeyType="search"
            placeholder="Search name or address" placeholderTextColor={colors.textTertiary}
            autoCorrect={false} accessibilityLabel="Search deliveries" />
          {!!query && (
            <Touchable onPress={() => setQuery('')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
            </Touchable>
          )}
        </View>

        <View style={styles.filters}>
          <Chips value={filter} onChange={(next) => setFilter(next === filter ? null : next)} options={[
            { key: 'todo', label: `To deliver ${s.left.length}` },
            { key: 'delivered', label: `Delivered ${s.delivered.length}` },
            { key: 'failed', label: `Failed ${s.failed.length}` },
          ]} />
        </View>
      </>}>

      {s.toLoad.length > 0 && (
        <Link icon="cube-outline" title={`Load ${plural(s.toLoad.length, 'new order')}`}
          onPress={() => navigation.navigate('LoadUp')} />
      )}
      <View style={styles.list}>
        {found.length === 0 && !!wanted && <Muted>No delivery matches “{query.trim()}”.</Muted>}
        {found.length === 0 && !wanted && filter === 'delivered' && <Muted>Nothing delivered yet.</Muted>}
        {found.length === 0 && !wanted && filter === 'failed' && <Muted>Nothing has failed.</Muted>}
        {found.map((d, i) => {
          const { street, area } = splitAddress(d.customer.address, d.customer.district);
          const delivered = s.delivered.includes(d);
          const failed = s.failed.includes(d);
          // Still to do: what to collect. Finished: what the order was worth.
          const amount = delivered || failed ? d.orderInfo.total : owedBy(d);
          return (
            <Row key={d.orderId} title={d.customer.name} last={i === found.length - 1}
              sub={`${[street, area].filter((p, n, parts) => p && parts.indexOf(p) === n).join(', ')}\n${parcelOf(d)}`}
              tag={delivered ? 'Delivered' : failed ? 'Failed' : statusOf(d) === 'IN_TRANSIT' ? 'On the way' : undefined}
              tagColor={delivered ? colors.success : failed ? colors.danger : undefined}
              right={amount > 0 ? `LKR ${formatAmount(amount)}` : 'Paid'}
              onPress={() => open(d.orderId)} />
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: 8 },
  title: { marginBottom: 12 },
  filters: { marginTop: 12 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 16,
    backgroundColor: colors.surface, borderRadius: radius,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontFamily: fonts.body, fontSize: 15, color: colors.textPrimary },
});
