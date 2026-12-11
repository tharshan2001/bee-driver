import { Platform } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import api from '../api/client';

export async function registerFcmToken(role: 'DRIVER' | 'AGENT' = 'DRIVER'): Promise<void> {
  try {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const authStatus = await messaging().requestPermission();
      const enabled = authStatus === messaging.AuthorizationStatus.AUTHORIZED
        || authStatus === messaging.AuthorizationStatus.PROVISIONAL;
      if (!enabled) {
        if (__DEV__) console.log('[FCM] Notification permission not granted');
        return;
      }
    }

    const fcmToken = await messaging().getToken();
    if (fcmToken) {
      await api.post(role === 'AGENT' ? '/agents/me/device-token' : '/driver/device-token', { fcmToken });
      if (__DEV__) console.log('[FCM] Token registered:', fcmToken.substring(0, 30) + '...');
    }
  } catch (e) {
    if (__DEV__) console.warn('[FCM] Registration failed:', e);
  }
}
