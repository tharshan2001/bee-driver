import { registerRootComponent } from 'expo';
import { Platform } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import { showLocalNotification } from './src/core/notifications/setupNotifications';
import { stopIfNoTrip } from './src/features/location/services/syncTracking';
import App from './App';

if (Platform.OS !== 'web') {
  try {
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      try {
        // Android has already shown a push that carries a notification: only data needs showing here.
        if (!remoteMessage.notification) await showLocalNotification(remoteMessage);
        const type = remoteMessage.data?.type;
        // The office cancelled or reassigned a trip while the app was closed.
        if (type === 'trip_cancelled' || type === 'trip_updated') await stopIfNoTrip();
      } catch (e) {
        if (__DEV__) console.log('[FCM] Background handler error:', e);
      }
    });
  } catch (e) {
    if (__DEV__) console.log('[FCM] Failed to register background handler:', e);
  }
}

registerRootComponent(App);
