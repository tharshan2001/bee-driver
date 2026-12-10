import React, { useCallback, useEffect, useState } from 'react';
import { View, RefreshControl, StyleSheet, Alert, Platform } from 'react-native';
import { haptics } from '../../../shared/haptics';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import messaging from '@react-native-firebase/messaging';
import { showLocalNotification } from '../../../core/notifications/setupNotifications';
import api from '../../../core/api/client';
import { cacheData, getCachedData } from '../../../core/storage/storage';
import type { Alert as AlertType } from '../../../core/api/types';
import type { RootStackNav } from '../../../navigation/types';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import { useToast } from '../../../shared/context/ToastContext';
import { timeAgo } from '../../../core/utils/helpers';
import { colors } from '../../../shared/theme';
import Screen from '../../../shared/components/Screen';
import { Link, Notice, Row, Title } from '../../../shared/components/ui';
import { useTrip } from '../../trips/TripContext';

type Nav = RootStackNav;

function remoteMessageToAlert(remoteMessage: any): AlertType | null {
  const data = remoteMessage?.data;
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, any>;
  if (!d.type || !d.title) return null;
  return {
    id: remoteMessage.messageId || Date.now().toString(),
    type: d.type as string,
    title: d.title as string,
    message: (d.message || d.body || '') as string,
    read: false,
    createdAt: new Date().toISOString(),
  } as AlertType;
}

export default function AlertsScreen() {
  const { refresh } = useTrip();
  const navigation = useNavigation<Nav>();
  const [data, setData] = useState<AlertType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const unreadCount = data.filter((a) => !a.read).length;

  const fetchAlerts = useCallback(async () => {
    setError(null);
    try {
      const [res, cachedPush] = await Promise.all([
        api.get('/alerts'),
        getCachedData<AlertType[]>('push-alerts'),
      ]);
      const raw = res.data?.data;
      const apiAlerts: AlertType[] = Array.isArray(raw) ? raw : raw?.content ?? [];
      const merged = cachedPush
        ? [...cachedPush, ...apiAlerts.filter((a) => !cachedPush.some((p) => p.id === a.id))]
        : apiAlerts;
      merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setData(merged);
      cacheData('alerts', merged);
    } catch (err: any) {
      const cached = await getCachedData<AlertType[]>('alerts');
      if (cached) {
        setData(cached);
      } else {
        setError(err?.message || 'Failed to load alerts');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchAlerts(); }, [fetchAlerts]));

  useEffect(() => {
    if (Platform.OS === 'web') return;
    try {
      const unsub = messaging().onMessage(async (remoteMessage) => {
        try {
          const alert = remoteMessageToAlert(remoteMessage);
          if (alert) {
            setData((prev) => {
              const next = [alert, ...prev];
              cacheData('alerts', next);
              cacheData('push-alerts', [alert, ...(prev.filter((a) => a.id !== alert.id))]);
              return next;
            });
            const orderId = remoteMessage?.data?.orderId as string | undefined;
            const isDelivery = alert.type?.toLowerCase().includes('delivery');
            Alert.alert(alert.title, alert.message || '', [
              { text: 'Dismiss', style: 'cancel' },
              {
                text: 'View',
                onPress: () => {
                  if (isDelivery && orderId) {
                    navigation.navigate('DeliveryDetail', { orderId });
                  } else {
                    navigation.navigate('AlertDetail', { alert });
                  }
                },
              },
            ]);
          }
          await showLocalNotification(remoteMessage);
        } catch (e) {
          if (__DEV__) console.log('[Alerts] onMessage error:', e);
        }
      });
      return () => unsub();
    } catch {}
  }, []);

  async function markAllRead() {
    try {
      await api.patch('/alerts/read-all');
      setData((prev) => prev.map((a) => ({ ...a, read: true })));
      haptics.success();
      refresh(); // clears the dot on the menu
    } catch (err: any) {
      haptics.error();
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Failed to mark all as read' });
    }
  }

  if (error && data.length === 0) {
    return <ErrorScreen message={error} onRetry={() => { setLoading(true); fetchAlerts(); }} />;
  }

  return (
    <Screen tab
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAlerts(); refresh(); }} />}>
      <View style={styles.header}>
        <Title>Alerts</Title>
        {unreadCount > 0 && <Link title="Mark all read" onPress={markAllRead} />}
      </View>
      {data.length === 0 && !loading && <Notice mood="calm" title="No alerts" sub="You are all caught up." />}
      {data.map((item, i) => (
        <Row key={item.id} title={item.title} last={i === data.length - 1}
          sub={`${item.message} · ${timeAgo(item.createdAt)}`}
          left={<View style={[styles.dot, item.read && { backgroundColor: 'transparent' }]} accessibilityLabel={item.read ? undefined : 'Unread'} />}
          onPress={() => {
            setData((prev) => prev.map((a) => (a.id === item.id ? { ...a, read: true } : a)));
            navigation.navigate('AlertDetail', { alert: item });
          }} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
});
