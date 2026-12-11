import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { cacheData, getCachedData } from '../../../core/storage/storage';
import { isBackgroundRestricted } from '../../location/services/NativeLocationModule';

const PERMISSION_CHECKED_KEY = 'permissions-checked-v2';

/** Something the app needs that is off, to be explained on screen. */
export interface Blocked {
  title: string;
  message: string;
  /** The label of the button that puts it right. */
  action: string;
  fix: () => unknown;
}

export function useAppPermissions() {
  const [blocked, setBlocked] = useState<Blocked | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    async function check(firstRun: boolean) {
      if (busy.current) return;
      busy.current = true;
      try {
        setBlocked(await findBlocked(firstRun));
      } finally {
        busy.current = false;
      }
    }

    check(true);
    // Location can be switched off from outside the app, so look again every time it comes back.
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') check(false); });
    return () => sub.remove();
  }, []);

  return { blocked, dismiss: () => setBlocked(null) };
}

/** Allows from the phone's own box while Android still shows it, otherwise opens the app's settings. */
async function allowLocation() {
  const { granted, canAskAgain } = await Location.getForegroundPermissionsAsync();
  if (granted) return;
  if (canAskAgain) await Location.requestForegroundPermissionsAsync();
  else await Linking.openSettings();
}

async function findBlocked(firstRun: boolean): Promise<Blocked | null> {
  let location = await Location.getForegroundPermissionsAsync();
  if (!location.granted && firstRun && location.canAskAgain) {
    location = await Location.requestForegroundPermissionsAsync();
  }
  if (!location.granted) {
    return {
      title: 'Allow location',
      message: 'eBee Go needs your location to share where your deliveries are.',
      action: 'Allow location',
      fix: allowLocation,
    };
  }

  if (!(await Location.hasServicesEnabledAsync())) {
    return {
      title: 'Turn on location',
      message: 'Location is switched off on this phone.',
      action: 'Turn on',
      // Rejects if the person says no, which needs nothing from us.
      fix: () => Location.enableNetworkProviderAsync().catch(() => {}),
    };
  }

  return findMissing(firstRun);
}

/**
 * Background use and notifications. Looked at every time, so a sheet shows only while something
 * is actually off; the phone's own boxes are raised once, on first run.
 */
async function findMissing(firstRun: boolean): Promise<Blocked | null> {
  const mayAsk = firstRun && !(await getCachedData<boolean>(PERMISSION_CHECKED_KEY));
  const openSettings = { action: 'Open Settings', fix: () => Linking.openSettings() };

  let background = await Location.getBackgroundPermissionsAsync();
  if (!background.granted && mayAsk) background = await Location.requestBackgroundPermissionsAsync();
  if (!background.granted) {
    return {
      title: 'Allow all the time',
      message: 'Choose "Allow all the time" so tracking carries on when the screen is off.',
      ...openSettings,
    };
  }

  // With this set, sharing stops as soon as the app is left.
  if (await isBackgroundRestricted()) {
    return {
      title: 'Allow background use',
      message: 'Your location stops when you leave eBee Go. In Settings, tap Battery, then choose "Unrestricted".',
      ...openSettings,
    };
  }

  let notifications = await Notifications.getPermissionsAsync();
  if (!notifications.granted && mayAsk) notifications = await Notifications.requestPermissionsAsync();
  if (mayAsk) await cacheData(PERMISSION_CHECKED_KEY, true);
  return notifications.granted ? null : {
    title: 'Allow notifications',
    message: 'So you hear about new deliveries.',
    ...openSettings,
  };
}
