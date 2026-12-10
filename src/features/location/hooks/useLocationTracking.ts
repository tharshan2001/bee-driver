import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import { cacheData, getCachedData, getTokens, onTokenChange } from '../../../core/storage/storage';
import { startNativeLocation, stopNativeLocation, setNativeDriverId } from '../services/NativeLocationModule';

const TRACKING_PREF_KEY = 'location-tracking-enabled';

// Android closes the app if the tracking service starts without location permission.
const mayTrack = async () => (await Location.getForegroundPermissionsAsync()).granted;

export function useLocationTracking(isActive: boolean, driverId?: string) {
  const [isTracking, setIsTracking] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!isActive || !driverId) {
      stopNativeTracking();
      return;
    }

    initTracking(driverId).catch((e) => {
      if (__DEV__) console.log('[Tracking] initTracking error:', e);
      startedRef.current = false;
      setIsTracking(false);
    });
  }, [isActive, driverId]);

  // Permission may have been allowed since: try again whenever the app comes back to the front.
  useEffect(() => {
    if (!isActive || !driverId) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') initTracking(driverId).catch(() => { startedRef.current = false; });
    });
    return () => sub.remove();
  }, [isActive, driverId]);

  // The native service keeps the token it was started with, and the server rejects it once it
  // expires. Hand it every new one so location keeps flowing.
  useEffect(() => onTokenChange((accessToken) => {
    if (!startedRef.current) return;
    mayTrack().then((ok) => (ok ? startNativeLocation(accessToken) : undefined)).catch((e) => {
      if (__DEV__) console.warn('[Location] token update failed:', e);
    });
  }), []);

  async function initTracking(driverId: string) {
    if (startedRef.current) return;
    startedRef.current = true;

    const pref = await getCachedData<boolean>(TRACKING_PREF_KEY);
    if (pref === false) {
      startedRef.current = false;
      return;
    }

    await setNativeDriverId(driverId);
    await doStart();
  }

  async function doStart() {
    try {
      const tokens = await getTokens();
      const authToken = tokens?.accessToken ?? '';

      if (!authToken) {
        if (__DEV__) console.warn('[Tracking] No auth token');
        startedRef.current = false;
        setIsTracking(false);
        return;
      }

      if (!(await mayTrack())) {
        startedRef.current = false;
        setIsTracking(false);
        return;
      }

      await startNativeLocation(authToken);
      cacheData(TRACKING_PREF_KEY, true);
      setIsTracking(true);
    } catch (e) {
      if (__DEV__) console.log('[Tracking] doStart error:', e);
      startedRef.current = false;
      setIsTracking(false);
    }
  }

  async function stopNativeTracking() {
    if (!startedRef.current) return;
    try {
      await stopNativeLocation();
    } catch (e) {
      if (__DEV__) console.log('[Tracking] stop error:', e);
    }
    startedRef.current = false;
    setIsTracking(false);
  }

  return { isTracking };
}
