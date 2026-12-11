import React from 'react';
import { RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import api from '../../../core/api/client';
import type { Alert } from '../../../core/api/types';
import Screen from '../../../shared/components/Screen';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import { Link, Notice, Row } from '../../../shared/components/ui';
import { timeAgo } from '../../../core/utils/helpers';
import { colors } from '../../../shared/theme';
import type { RootStackNav } from '../../../navigation/types';
import { isBadNews } from '../../alerts/about';
import { useAgent } from '../AgentContext';
import { useLoad } from '../parts';

type AgentAlert = Alert & { referenceId?: string; referenceType?: string };

export default function AgentAlertsScreen() {
  const navigation = useNavigation<RootStackNav>();
  const { refreshUnread } = useAgent();
  const { data, error, refreshing, refresh, reload } = useLoad(async () => {
    const res = await api.get('/alerts', { params: { size: 50 } });
    return (res.data?.data?.content ?? []) as AgentAlert[];
  });

  if (!data) return error ? <ErrorScreen message={error} onRetry={reload} /> : <LoadingScreen />;

  async function open(alert: AgentAlert) {
    if (!alert.read) {
      await api.patch(`/alerts/${alert.id}/read`).catch(() => {});
      refreshUnread();
    }
    if (alert.referenceType === 'order' && alert.referenceId) {
      navigation.navigate('AgentOrder', { orderId: alert.referenceId });
    } else if (alert.referenceType === 'commission') {
      navigation.popTo('MainTabs', { screen: 'Earnings' });
    } else {
      reload();
    }
  }

  async function readAll() {
    await api.patch('/alerts/read-all').catch(() => {});
    refreshUnread();
    reload();
  }

  return (
    <Screen back="Alerts" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      {data.some((a) => !a.read) && <Link title="Mark all read" onPress={readAll} />}
      {data.length === 0 && <Notice mood="calm" title="No alerts" sub="You are all caught up." />}
      {data.map((a, i) => (
        <Row key={a.id} title={a.title} sub={`${a.message} · ${timeAgo(a.createdAt)}`} bold={!a.read}
          danger={isBadNews(a)} last={i === data.length - 1}
          left={<Ionicons name="ellipse" size={10} color={a.read ? colors.background : colors.primary} />}
          onPress={() => open(a)} />
      ))}
    </Screen>
  );
}
