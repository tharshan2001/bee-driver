import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import api from '../../../core/api/client';
import type { DriverStats } from '../../../core/api/types';
import Screen from '../../../shared/components/Screen';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import { Card, Muted, Row, Title, Notice } from '../../../shared/components/ui';
import { formatAmount } from '../../../core/utils/helpers';

export default function StatsScreen() {
  const [stats, setStats] = useState<DriverStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.get('/driver/stats');
      setStats(res.data?.data ?? null);
    } catch (err: any) {
      setError(err?.message || 'Could not load your stats');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (error) return <ErrorScreen message={error} onRetry={load} />;
  if (!stats) return <LoadingScreen />;

  const rate = stats.totalDeliveries > 0 ? Math.round((stats.completedDeliveries / stats.totalDeliveries) * 100) : 0;

  return (
    <Screen back="My stats"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}>
      {stats.totalDeliveries === 0 ? <Notice mood="calm" title="No deliveries yet" sub="Your numbers show here after your first one." /> : <>
      <Card tint="yellow">
        <Muted>Delivered</Muted>
        <Title size={56}>{stats.completedDeliveries}</Title>
        <Muted>{rate}% of {stats.totalDeliveries} deliveries</Muted>
      </Card>
      <View style={{ marginTop: 8 }}>
        <Row title="Failed" right={`${stats.failedDeliveries}`} />
        <Row title="Expenses claimed" right={`LKR ${formatAmount(stats.totalExpensesClaimed ?? 0)}`} last />
      </View>
      </>}
    </Screen>
  );
}
