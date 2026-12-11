import React from 'react';
import { RefreshControl } from 'react-native';
import Screen from '../../../shared/components/Screen';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import { Notice, Row } from '../../../shared/components/ui';
import { formatDate } from '../../../core/utils/helpers';
import { fetchPayouts } from '../api';
import { lkr } from '../format';
import { useLoad } from '../parts';

export default function PayoutsScreen() {
  const { data, error, refreshing, refresh, reload } = useLoad(fetchPayouts);
  if (!data) return error ? <ErrorScreen message={error} onRetry={reload} /> : <LoadingScreen />;
  return (
    <Screen back="Payouts" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      {data.length === 0 && <Notice mood="calm" title="No payouts yet" sub="Money paid to you shows here." />}
      {data.map((p, i) => (
        <Row key={p.id} title={formatDate(p.paidAt || p.createdAt)} sub={p.paidAt ? 'Paid' : 'Being paid'}
          right={lkr(p.totalAmount)} last={i === data.length - 1} />
      ))}
    </Screen>
  );
}
