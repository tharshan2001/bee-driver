import React, { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import api from '../../../core/api/client';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import SwipeToConfirm from '../../../shared/components/SwipeToConfirm';
import Touchable from '../../../shared/components/Touchable';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import { Amount, Card, Link, Muted, Notice, Row, Title } from '../../../shared/components/ui';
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

  return (
    <Screen tab refreshControl={pulling}
      footer={finished ? <Button title="Finish trip" onPress={() => navigation.navigate('FinishTrip')} /> : null}
      header={<>
        <Title>{trip.name}</Title>
        <Muted>
          {finished ? `${s.done} of ${s.total} done` : `${s.left.length} to do · LKR ${formatAmount(s.toCollect)} to collect`}
        </Muted>

        <View style={styles.strip}>
          <Action icon="checkmark-circle" color={colors.success} label={`Delivered ${s.delivered.length}`}
            onPress={() => navigation.navigate('OrderList', { kind: 'delivered' })} />
          <View style={styles.rule} />
          <Action icon="close-circle" color={colors.danger} label={`Failed ${s.failed.length}`}
            onPress={() => navigation.navigate('OrderList', { kind: 'failed' })} />
          <View style={styles.rule} />
          <Action icon="receipt-outline" color={colors.textPrimary} label="Expense"
            onPress={() => navigation.navigate('CreateExpense', { tripId: trip.id })} />
        </View>
      </>}>

      {finished ? (
        <Notice mood="excited" title="All done" sub="Finish the trip when you are back." />
      ) : (
        <>
          {s.toLoad.length > 0 && (
            <Link icon="cube-outline" title={`Load ${plural(s.toLoad.length, 'new order')}`}
              onPress={() => navigation.navigate('LoadUp')} />
          )}
          <View style={styles.list}>
            {s.left.map((d, i) => {
              const { street, area } = splitAddress(d.customer.address, d.customer.district);
              return (
                <Row key={d.orderId} title={d.customer.name} last={i === s.left.length - 1}
                  sub={[street, area].filter((p, n, all) => p && all.indexOf(p) === n).join(', ')}
                  tag={statusOf(d) === 'IN_TRANSIT' ? 'On the way' : undefined}
                  right={owedBy(d) > 0 ? formatAmount(owedBy(d)) : 'Paid'}
                  onPress={() => open(d.orderId)} />
              );
            })}
          </View>
        </>
      )}
    </Screen>
  );
}

function Action({ icon, color, label, onPress }: {
  icon: keyof typeof Ionicons.glyphMap; color: string; label: string; onPress: () => void;
}) {
  return (
    <Touchable style={styles.action} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={styles.actionText}>{label}</Text>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  note: { fontFamily: fonts.body, fontSize: 15, color: colors.textPrimary, marginTop: 2 },
  strip: { flexDirection: 'row', marginTop: 18, backgroundColor: colors.surface, borderRadius: radius },
  rule: { width: 1, backgroundColor: colors.background },
  action: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14 },
  actionText: { fontFamily: fonts.body, fontSize: 13, color: colors.textPrimary },
  list: { marginTop: 8 },
});
