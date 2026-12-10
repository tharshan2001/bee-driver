import React, { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import Mascot, { Mood } from '../../../shared/components/Mascot';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import { Card, Link, Muted, Row, Segments, Tiles, Title } from '../../../shared/components/ui';
import type { DriverDelivery } from '../../../core/api/types';
import { useTrip } from '../../trips/TripContext';
import { owedBy, plural, summarise } from '../../trips/summary';
import { splitAddress } from '../../deliveries/address';
import { formatAmount } from '../../../core/utils/helpers';
import { colors, fonts } from '../../../shared/theme';
import type { RootStackNav } from '../../../navigation/types';

/** Home only shows where the day stands. Nothing here changes anything. */
export default function DashboardScreen() {
  const navigation = useNavigation<RootStackNav>();
  const { trip, deliveries, loading, error, name, lastTrip, refresh } = useTrip();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  async function pull() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  if (loading) return <LoadingScreen />;
  if (error && !trip) return <ErrorScreen message={error} onRetry={refresh} />;

  const s = summarise(deliveries);
  const way = s.onWay;

  const openTrip = () => navigation.navigate('Trip' as never);
  const openDelivery = (orderId: string) => navigation.navigate('DeliveryDetail', { orderId });

  let footer: React.ReactNode = null;
  let body: React.ReactNode;

  if (!trip) {
    body = (
      <>
        <Card tint="yellow" style={styles.emptyHero}>
          <Mascot mood="sleepy" height={150} />
          <Title style={{ marginTop: 14, textAlign: 'center' }}>No trip yet</Title>
          <Muted style={{ textAlign: 'center' }}>The office will add your next one.</Muted>
        </Card>
        {lastTrip && (
          <Section title={`Your last trip · ${lastTrip.name}`}>
            <Line label="Delivered" value={`${lastTrip.delivered}`} />
            <Line label="Failed" value={`${lastTrip.failed}`} />
            {lastTrip.km != null && <Line label="Distance" value={`${lastTrip.km} km`} />}
          </Section>
        )}
      </>
    );
  } else if (trip.status === 'PLANNED') {
    const count = trip.orderCount || 0;
    const owed = trip.outstandingAmount || 0;
    body = (
      <>
        <Hero heading={'Your trip\nis ready'} mood="happy" done={0} total={count || 1}
          collect={owed} caption={count ? `${plural(count, 'delivery')} · Start it from the Trip tab` : 'Start it from the Trip tab'} />
        {!!trip.notes && (
          <Card><Muted>From the office</Muted><Text style={styles.note}>{trip.notes}</Text></Card>
        )}
      </>
    );
  } else if (way) {
    const { street, area } = splitAddress(way.customer.address, way.customer.district);
    const open = () => navigation.navigate('DeliveryDetail', { orderId: way.orderId });
    footer = <Button title="Open delivery" onPress={open} />;
    body = (
      <>
        <Card tint="yellow" onPress={open} style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Muted>On the way to</Muted>
              <Title size={30} style={{ marginTop: 6 }}>{way.customer.name}</Title>
            </View>
            <Mascot mood="wink" height={122} />
          </View>
          <Text style={styles.address}>{street}</Text>
          <Muted>{area}</Muted>
          <View style={styles.divider} />
          <View style={styles.split}>
            <Muted>{owedBy(way) > 0 ? 'Collect cash' : 'Already paid'}</Muted>
            {owedBy(way) > 0 && <Text style={styles.cash}>LKR {formatAmount(owedBy(way))}</Text>}
          </View>
        </Card>
        <Tiles items={[
          { value: `${s.left.length - 1}`, label: 'more after this' },
          { value: `${s.done} of ${s.total}`, label: 'done' },
        ]} />
      </>
    );
  } else if (s.total > 0 && s.left.length === 0) {
    const spent = (trip.expenses ?? []).reduce((sum, e) => sum + (e.amount || 0), 0);
    body = (
      <>
        <Hero heading={'All\ndone'} mood="excited" done={s.done} total={s.total} caption="Finish it from the Trip tab" />
        <Section title="Before you finish">
          <Line label="Trip expenses" value={spent > 0 ? `LKR ${formatAmount(spent)}` : 'None added'} />
          <Line label="Distance" value="Add when finishing" />
        </Section>
      </>
    );
  } else {
    body = (
      <>
        <Hero heading={`${s.left.length} to deliver`} mood="happy" done={s.done} total={s.total} collect={s.toCollect} />
        <NextOrders orders={s.left} onOpen={openDelivery} onAll={openTrip} />
      </>
    );
  }

  return (
    <Screen tab footer={footer} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} />}>
      <View style={styles.header}>
        <Muted>{name ? `Hi, ${name}` : 'Hi'}</Muted>
        {trip ? (
          <View style={styles.route} accessible accessibilityLabel={`Route: ${trip.name}`}>
            <MaterialCommunityIcons name="navigation-variant-outline" size={24} color={colors.textPrimary} />
            <Title size={22} style={{ flex: 1 }}>{trip.name}</Title>
          </View>
        ) : <Title size={26}>Today</Title>}
      </View>
      {body}
    </Screen>
  );
}

function Hero({ heading, caption, mood, done, total, collect }: {
  heading: string; caption?: string; mood: Mood; done: number; total: number;
  /** Cash still to be collected; left out when there is none. */
  collect?: number;
}) {
  return (
    <Card tint="yellow" style={styles.compact}>
      <View style={styles.compactTop}>
        <View style={{ flex: 1 }}>
          <Title size={28}>{heading}</Title>
          {!!collect && <Text style={styles.collect}>LKR {formatAmount(collect)} to collect</Text>}
        </View>
        <Mascot mood={mood} height={92} />
      </View>
      <View style={{ marginTop: 14 }}><Segments done={done} total={total} /></View>
      {!!caption && <Muted style={{ fontSize: 13, marginTop: 8 }}>{caption}</Muted>}
    </Card>
  );
}

/** The first few still to deliver; the rest are on the Trip tab. */
function NextOrders({ orders, onOpen, onAll }: {
  orders: DriverDelivery[]; onOpen: (orderId: string) => void; onAll: () => void;
}) {
  const shown = orders.slice(0, 6);
  return (
    <Card style={styles.orders}>
      <Text style={styles.ordersTitle}>Next orders</Text>
      {shown.map((d, i) => (
        <Row key={d.orderId} title={d.customer.name} last={i === shown.length - 1}
          sub={splitAddress(d.customer.address, d.customer.district).area}
          right={owedBy(d) > 0 ? formatAmount(owedBy(d)) : 'Paid'} quiet={owedBy(d) <= 0}
          onPress={() => onOpen(d.orderId)} />
      ))}
      <View style={styles.viewAll}>
        <Link title="View all orders" icon="arrow-forward" iconAfter onPress={onAll} />
      </View>
    </Card>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Muted>{title}</Muted>
      {children}
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <Text style={styles.lineLabel}>{label}</Text>
      <Text style={styles.lineValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 0 },
  route: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  hero: { marginTop: 8 },
  compact: { marginTop: 14, paddingTop: 18, paddingBottom: 18 },
  compactTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  collect: { fontFamily: fonts.medium, fontSize: 15, color: colors.textPrimary, marginTop: 8 },
  emptyHero: { alignItems: 'center', paddingVertical: 34, marginTop: 8 },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  note: { fontFamily: fonts.body, fontSize: 15, color: colors.textPrimary, marginTop: 2 },
  address: { fontFamily: fonts.body, fontSize: 16, color: colors.textPrimary, marginTop: 10 },
  divider: { height: 1, backgroundColor: colors.background, marginVertical: 14 },
  split: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  cash: { fontFamily: fonts.title, fontSize: 22, color: colors.textPrimary },
  orders: { marginTop: 16, paddingTop: 16, paddingBottom: 0, paddingHorizontal: 16 },
  viewAll: { alignSelf: 'flex-end' },
  ordersTitle: { fontFamily: fonts.title, fontSize: 18, color: colors.textPrimary },
  section: { marginTop: 18, paddingHorizontal: 4 },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: colors.separator },
  lineLabel: { fontFamily: fonts.body, fontSize: 15, color: colors.textPrimary },
  lineValue: { fontFamily: fonts.title, fontSize: 16, color: colors.textPrimary },
});
