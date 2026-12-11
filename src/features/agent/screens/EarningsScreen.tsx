import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { RootStackNav } from '../../../navigation/types';
import { RefreshControl, StyleSheet, View } from 'react-native';
import Screen from '../../../shared/components/Screen';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import Mascot from '../../../shared/components/Mascot';
import { Card, Link, Muted, Row, Title } from '../../../shared/components/ui';
import { formatDate } from '../../../core/utils/helpers';
import { fetchCommissions } from '../api';
import { lkr } from '../format';
import { useLoad } from '../parts';
import { figures } from '../../../shared/theme';

const WORDS: Record<string, string> = {
  PENDING: 'Waiting', CALCULATED: 'Waiting', APPROVED: 'Approved', PROCESSING: 'Being paid',
  PAID: 'Paid', REJECTED: 'Rejected', ERROR: 'Check with office', CANCELLED: 'Cancelled',
};
const OWED = ['PENDING', 'CALCULATED', 'APPROVED', 'PROCESSING'];
const STEP = 30;

export default function EarningsScreen() {
  const { data, error, refreshing, refresh, reload } = useLoad(fetchCommissions);
  const [shown, setShown] = useState(STEP);
  const navigation = useNavigation<RootStackNav>();
  if (!data) return error ? <ErrorScreen message={error} onRetry={reload} /> : <LoadingScreen />;

  const owed = data.filter((c) => OWED.includes(c.status)).reduce((sum, c) => sum + c.commissionAmount, 0);

  return (
    <Screen tab refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <Title>Earnings</Title>
      <Card style={styles.owed}>
        <View style={{ flex: 1 }}>
          <Muted>Waiting to be paid</Muted>
          <Title style={figures}>{lkr(owed)}</Title>
          <View style={{ alignSelf: 'flex-start' }}>
            <Link title="See payouts" icon="chevron-forward" iconAfter onPress={() => navigation.navigate('Payouts')} />
          </View>
        </View>
        <Mascot mood="cash" height={104} />
      </Card>
      {data.length === 0 && <Muted style={{ marginTop: 16 }}>Commission from your orders shows here.</Muted>}
      {data.slice(0, shown).map((c, i) => (
        <Row key={c.id} title={c.orderNumber} sub={`${formatDate(c.createdAt)} · ${WORDS[c.status] ?? c.status}`}
          right={lkr(c.commissionAmount)} last={i === data.length - 1}
          onPress={c.orderId ? () => navigation.navigate('AgentOrder', { orderId: c.orderId! }) : undefined} />
      ))}
      {data.length > shown && <Link title="Show more" onPress={() => setShown((n) => n + STEP)} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  owed: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
});
