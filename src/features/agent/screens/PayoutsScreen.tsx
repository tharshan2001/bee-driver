import React from 'react';
import { RefreshControl } from 'react-native';
import Screen from '../../../shared/components/Screen';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import { Notice, Row } from '../../../shared/components/ui';
import { formatDate } from '../../../core/utils/helpers';
import { fetchCommissions, fetchPayouts } from '../api';
import { lkr } from '../format';
import { useLoad } from '../parts';

/**
 * Money paid to the agent. A commission is paid before the office makes a statement for it,
 * so paid commissions that are on no statement are listed too.
 */
async function fetchPaid() {
  const [statements, commissions] = await Promise.all([fetchPayouts(), fetchCommissions()]);
  return [
    ...statements.map((p) => ({ id: p.id, date: p.paidAt || p.createdAt, note: 'Statement', amount: p.totalAmount })),
    ...commissions
      .filter((c) => c.status === 'PAID' && !c.payoutId)
      .map((c) => ({ id: c.id, date: c.paidAt || c.createdAt, note: c.orderNumber, amount: c.commissionAmount })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export default function PayoutsScreen() {
  const { data, error, refreshing, refresh, reload } = useLoad(fetchPaid);
  if (!data) return error ? <ErrorScreen message={error} onRetry={reload} /> : <LoadingScreen />;
  return (
    <Screen back="Payouts" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      {data.length === 0 && <Notice mood="calm" title="No payouts yet" sub="Money paid to you shows here." />}
      {data.map((p, i) => (
        <Row key={p.id} title={formatDate(p.date)} sub={p.note} right={lkr(p.amount)} last={i === data.length - 1} />
      ))}
    </Screen>
  );
}
