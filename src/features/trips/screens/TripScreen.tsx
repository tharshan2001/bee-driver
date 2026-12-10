import React, { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import api from '../../../core/api/client';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import SwipeToConfirm from '../../../shared/components/SwipeToConfirm';
import Touchable from '../../../shared/components/Touchable';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import { Amount, Card, Chips, Link, Muted, Notice, Row, Title } from '../../../shared/components/ui';
import { useToast } from '../../../shared/context/ToastContext';
import { haptics } from '../../../shared/haptics';
import { formatAmount } from '../../../core/utils/helpers';
import { colors, fonts, radius } from '../../../shared/theme';
import type { RootStackNav } from '../../../navigation/types';
import { splitAddress } from '../../deliveries/address';
import { useTrip } from '../TripContext';
import { owedBy, plural, statusOf, summarise } from '../summary';
import { LoadList, LoadSwipe } from './LoadUp';

/** The round itself: start it, load up, work through it, finish it. */
export default function TripScreen() {
  const navigation = useNavigation<RootStackNav>();
  const toast = useToast();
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
        <Notice mood="sleepy" title="No trip yet" sub="The office will add your next one." />
      </Screen>
    );
  }

  if (trip.status === 'PLANNED') {
    const start = async () => {
      try {
        await api.patch(`/driver/trips/${trip.id}/start`);
        haptics.confirm();
        await refresh();
      } catch (err: any) {
        haptics.error();
        toast.show({ type: 'error', title: err?.response?.data?.message || 'Could not start the trip' });
        await refresh();
      }
    };
    return (
      <Screen tab refreshControl={pulling}
        footer={<SwipeToConfirm key="start" label="Swipe to start trip" color={colors.primary} onConfirm={start} />}>
        <Title>{trip.name}</Title>
        <Muted>{trip.orderCount ? `Today · ${plural(trip.orderCount, 'delivery')}` : 'Ready to start'}</Muted>
        {!!trip.notes && (
          <Card tint="yellow"><Muted>From the office</Muted><Text style={styles.note}>{trip.notes}</Text></Card>
        )}
        {!!trip.outstandingAmount && <Amount label="To collect" value={`LKR ${formatAmount(trip.outstandingAmount)}`} />}
      </Screen>
    );
  }

  const s = summarise(deliveries);
  // Nothing has left yet: loading up is the only job.
  const nothingLoaded = s.left.length > 0 && s.done === 0 && s.toLoad.length === s.left.length;

  if (nothingLoaded) {
    return (
      <Screen tab refreshControl={pulling} footer={<LoadSwipe orders={s.toLoad} />}>
        <LoadList orders={s.toLoad} />
      </Screen>
    );
  }

  const finished = s.left.length === 0;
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
      footer={finished ? <Button title="Finish trip" onPress={() => navigation.navigate('FinishTrip')} /> : null}
      header={<>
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
              sub={[street, area].filter((p, n, parts) => p && parts.indexOf(p) === n).join(', ')}
              tag={delivered ? 'Delivered' : failed ? 'Failed' : statusOf(d) === 'IN_TRANSIT' ? 'On the way' : undefined}
              tagColor={delivered ? colors.success : failed ? colors.danger : undefined}
              right={amount > 0 ? formatAmount(amount) : 'Paid'}
              onPress={() => open(d.orderId)} />
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { fontFamily: fonts.body, fontSize: 15, color: colors.textPrimary, marginTop: 2 },
  list: { marginTop: 8 },
  filters: { marginTop: 12 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 16,
    backgroundColor: colors.surface, borderRadius: radius,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontFamily: fonts.body, fontSize: 15, color: colors.textPrimary },
});
