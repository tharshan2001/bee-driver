import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import { getTokens, onTokenChange } from '../../../core/storage/storage';
import { startNativeLocation, setNativeDriverId } from '../services/NativeLocationModule';

// Android closes the app if the tracking service starts without location permission.
const mayTrack = async () => (await Location.getForegroundPermissionsAsync()).granted;

/**
 * Shares the phone's location for as long as the driver is signed in, app open or not.
 * Signing out stops it (see AuthContext). `driverId` is null while signed out.
 */
export function useLocationTracking(driverId: string | null) {
  const driverRef = useRef(driverId);
  driverRef.current = driverId;

  const apply = useCallback(async () => {
    if (!driverId) return;
    const token = (await getTokens())?.accessToken;
    // They may have signed out while the token was being read.
    if (!token || !(await mayTrack()) || !driverRef.current) return;
    await setNativeDriverId(driverId);
    await startNativeLocation(token);
  }, [driverId]);

  const start = useCallback(() => {
    apply().catch((e) => { if (__DEV__) console.warn('[Location] start failed:', e); });
  }, [apply]);

  useEffect(() => { start(); }, [start]);

  // Permission may have been allowed since: try again whenever the app comes back to the front.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') start(); });
    return () => sub.remove();
  }, [start]);

  // The native service keeps the token it was started with, and the server rejects it once it
  // expires. Hand it every new one so location keeps flowing.
  useEffect(() => onTokenChange(start), [start]);
}
