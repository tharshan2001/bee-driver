import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import messaging from '@react-native-firebase/messaging';
import { openLiveFeed } from '../../core/api/stompClient';
import { emitLiveChange } from '../../core/live';
import { showLocalNotification } from '../../core/notifications/setupNotifications';
import type { Alert } from '../../core/api/types';
import { useAuth } from '../../context/AuthContext';
import ConfirmSheet from '../../shared/components/ConfirmSheet';
import type { RootStackNav } from '../../navigation/types';
import { aboutTab, isBadNews } from '../alerts/about';
import { useTrip } from '../trips/TripContext';

interface Incoming { title: string; message: string; type: string; orderId?: string }

/**
 * Keeps the open app in step with the office: a push shows itself wherever the person is, and the
 * live feeds reload the screens when something changes.
 */
export default function LiveUpdates() {
  const navigation = useNavigation<RootStackNav>();
  const { driverId } = useAuth();
  const { refresh } = useTrip();
  // Kept after closing so the sheet can slide away.
  const [incoming, setIncoming] = useState<Incoming | null>(null);
  const [popup, setPopup] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // One change often arrives as several messages: reload once for all of them.
  const reload = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { refresh(); emitLiveChange(); }, 400);
  }, [refresh]);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    return messaging().onMessage(async (remoteMessage) => {
      const data = (remoteMessage.data ?? {}) as Record<string, string>;
      const title = data.title || remoteMessage.notification?.title;
      if (title) {
        const message = data.message || remoteMessage.notification?.body || '';
        setIncoming({ title, message, type: data.type ?? '', orderId: data.orderId });
        setPopup(true);
      }
      reload();
      await showLocalNotification(remoteMessage); // the tone: Android stays quiet while the app is open
    });
  }, [reload]);

  useEffect(() => {
    if (!driverId) return;
    let close: (() => void) | undefined;
    function open() {
      close ??= openLiveFeed(
        ['/user/queue/alerts', '/topic/trips', `/topic/trip-orders/${driverId}`],
        // Every driver's trips go out on /topic/trips: only this one's matter.
        (topic, body) => { if (topic !== '/topic/trips' || body.driverId === driverId) reload(); },
      );
    }
    open();
    // Nothing is listened to in the background, so catch up on coming back.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') { open(); reload(); } else if (state === 'background') { close?.(); close = undefined; }
    });
    return () => { sub.remove(); close?.(); };
  }, [driverId, reload]);

  // The two things alerts are sorted by.
  const alert = { type: incoming?.type ?? '', title: incoming?.title ?? '' } as Alert;

  function view() {
    setPopup(false);
    if (!incoming) return;
    if (incoming.orderId) {
      navigation.navigate('DeliveryDetail', { orderId: incoming.orderId });
      return;
    }
    const tab = aboutTab(alert);
    navigation.navigate('MainTabs', { screen: tab ?? 'Alerts' });
  }

  return (
    <ConfirmSheet visible={popup} title={incoming?.title ?? ''} message={incoming?.message}
      action="View" dismiss="Not now"
      mood={isBadNews(alert) ? 'surprised' : incoming?.type === 'trip_assigned' ? 'excited' : 'happy'} onConfirm={view} onClose={() => setPopup(false)} />
  );
}
