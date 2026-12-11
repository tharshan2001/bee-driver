import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import { getTokens, onTokenChange } from '../../../core/storage/storage';
import { startNativeLocation, stopNativeLocation, setNativeDriverId } from '../services/NativeLocationModule';

// Android closes the app if the tracking service starts without location permission.
const mayTrack = async () => (await Location.getForegroundPermissionsAsync()).granted;

/**
 * Shares the phone's location while a trip is in progress, and at no other time.
 * `onTrip` is null while that is not yet known, which leaves things as they are.
 */
export function useLocationTracking(onTrip: boolean | null, driverId: string | null) {
  const onTripRef = useRef(onTrip);
  onTripRef.current = onTrip;

  const start = useCallback(async (id: string) => {
    const token = (await getTokens())?.accessToken;
    // The trip may have ended while the token was being read.
    if (!token || !(await mayTrack()) || !onTripRef.current) return;
    await setNativeDriverId(id);
    await startNativeLocation(token);
  }, []);

  const apply = useCallback(() => {
    if (onTripRef.current === false) stopNativeLocation();
    else if (onTripRef.current && driverId) {
      start(driverId).catch((e) => { if (__DEV__) console.warn('[Location] start failed:', e); });
    }
  }, [driverId, start]);

  useEffect(() => { apply(); }, [onTrip, apply]);

  // Permission may have been allowed since: try again whenever the app comes back to the front.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') apply(); });
    return () => sub.remove();
  }, [apply]);

  // The native service keeps the token it was started with, and the server rejects it once it
  // expires. Hand it every new one so location keeps flowing.
  useEffect(() => onTokenChange(() => { if (onTripRef.current) apply(); }), [apply]);
}
