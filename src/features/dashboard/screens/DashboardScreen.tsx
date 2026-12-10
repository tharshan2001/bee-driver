import React, { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import Mascot, { Mood } from '../../../shared/components/Mascot';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import { Card, Muted, Row, Segments, Tiles, Title } from '../../../shared/components/ui';
import { useTrip } from '../../trips/TripContext';
import { byArea, owedBy, plural, summarise } from '../../trips/summary';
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

  const openTrip = () => navigation.navigate('Trip' as never);
  const s = summarise(deliveries);
  const way = s.onWay;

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
    footer = <Button title="View trip" onPress={openTrip} />;
    body = (
      <>
        <Hero heading={'Your trip\nis ready'} mood="happy" done={0} total={count || 1}
          caption={count ? plural(count, 'delivery') : 'Start it from the Trip tab'} />
        {(count > 0 || owed > 0) && (
          <Tiles items={[
            ...(owed > 0 ? [{ value: formatAmount(owed), label: 'LKR to collect' }] : []),
            ...(count > 0 ? [{ value: `${count}`, label: count === 1 ? 'delivery' : 'deliveries' }] : []),
          ]} />
        )}
        {!!trip.notes && (
          <Card><Muted>From the office</Muted><Text style={styles.note}>{trip.notes}</Text></Card>
        )}
      </>
    );
  } else if (way) {
    const { street, area } = splitAddress(way.customer.address, way.customer.district);
    const open = () => navigation.navigate('DeliveryDetail', { orderId: way.orderId });
    const after = byArea(s.left.filter((d) => d.orderId !== way.orderId));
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
        {after.length > 0 && <Areas title="After this" groups={after} />}
      </>
    );
  } else if (s.total > 0 && s.left.length === 0) {
    const spent = (trip.expenses ?? []).reduce((sum, e) => sum + (e.amount || 0), 0);
    footer = <Button title="View trip" onPress={openTrip} />;
    body = (
      <>
        <Hero heading={'All\ndone'} mood="excited" done={s.done} total={s.total} caption={`${s.done} of ${s.total} done`} />
        <Tiles items={[
          { value: `${s.delivered.length}`, label: 'delivered' },
          { value: `${s.failed.length}`, label: 'failed' },
        ]} />
        <Section title="Before you finish">
          <Line label="Trip expenses" value={spent > 0 ? `LKR ${formatAmount(spent)}` : 'None added'} />
          <Line label="Distance" value="Add when finishing" />
        </Section>
      </>
    );
  } else {
    footer = <Button title="Choose a delivery" onPress={openTrip} />;
    body = (
      <>
        <Hero heading={`${s.left.length} to\ndeliver`} mood="happy" done={s.done} total={s.total} caption={`${s.done} of ${s.total} done`} />
        <Tiles items={[
          { value: formatAmount(s.toCollect), label: 'LKR to collect' },
          { value: `${s.delivered.length} · ${s.failed.length}`, label: 'delivered · failed' },
        ]} />
        <Areas title="Left by area" groups={byArea(s.left)} />
      </>
    );
  }

  return (
    <Screen tab footer={footer} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} />}>
      <View style={styles.header}>
        <Muted>{name ? `Hi, ${name}` : 'Hi'}</Muted>
        <Title size={26}>{trip?.name ?? 'Today'}</Title>
      </View>
      {body}
    </Screen>
  );
}

function Hero({ heading, caption, mood, done, total }: {
  heading: string; caption: string; mood: Mood; done: number; total: number;
}) {
  return (
    <Card tint="yellow" style={styles.hero}>
      <View style={styles.heroTop}>
        <Title size={34} style={{ flex: 1, marginTop: 14 }}>{heading}</Title>
        <Mascot mood={mood} height={122} />
      </View>
      <View style={{ marginTop: 12, marginBottom: 10 }}><Segments done={done} total={total} /></View>
      <Muted style={{ fontSize: 13 }}>{caption}</Muted>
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

function Areas({ title, groups }: { title: string; groups: ReturnType<typeof byArea> }) {
  const shown = groups.slice(0, 4);
  const more = groups.length - shown.length;
  return (
    <Section title={title}>
      {shown.map(([area, list]) => <Line key={area} label={area} value={`${list.length}`} />)}
      {more > 0 && <Muted style={{ fontSize: 13, marginTop: 6 }}>{plural(more, 'more area')}</Muted>}
    </Section>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 6 },
  hero: { marginTop: 8 },
  emptyHero: { alignItems: 'center', paddingVertical: 34, marginTop: 8 },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  note: { fontFamily: fonts.body, fontSize: 15, color: colors.textPrimary, marginTop: 2 },
  address: { fontFamily: fonts.body, fontSize: 16, color: colors.textPrimary, marginTop: 10 },
  divider: { height: 1, backgroundColor: colors.background, marginVertical: 14 },
  split: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  cash: { fontFamily: fonts.title, fontSize: 22, color: colors.textPrimary },
  section: { marginTop: 18, paddingHorizontal: 4 },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: colors.separator },
  lineLabel: { fontFamily: fonts.body, fontSize: 15, color: colors.textPrimary },
  lineValue: { fontFamily: fonts.title, fontSize: 16, color: colors.textPrimary },
});
