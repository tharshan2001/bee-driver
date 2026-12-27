import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Android never changes a channel's sound once it exists, so a new tone needs a new channel. The server
// still names the old one: with that gone, Android uses the default set in firebase.json, which is this one.
const CHANNEL_ID = 'delivery-alerts-hop';
const OLD_CHANNEL_ID = 'delivery-alerts';
const SOUND = 'ebee_hop.wav';
const CHANNEL_NAME = 'Delivery Alerts';

export async function setupNotificationChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: CHANNEL_NAME,
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 100, 50, 100],
      lightColor: '#FFC107',
      sound: SOUND,
    });
    await Notifications.deleteNotificationChannelAsync(OLD_CHANNEL_ID);
  }
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function showLocalNotification(remoteMessage: any) {
  try {
    const data = remoteMessage?.data as Record<string, any> | undefined;
    const notif = remoteMessage?.notification as Record<string, any> | undefined;
    const title = data?.title || notif?.title || 'eBee Go';
    const body = data?.message || data?.body || notif?.body || '';
    const orderId = data?.orderId;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { orderId },
        sound: SOUND,
        color: '#FFC107',
      },
      trigger: Platform.OS === 'android' ? { channelId: CHANNEL_ID } : null,
    });
  } catch (e) {
    if (__DEV__) console.log('[Notifications] Failed to show local notification:', e);
  }
}
