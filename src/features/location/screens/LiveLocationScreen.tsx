import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform } from 'react-native';
import * as Location from 'expo-location';
import { useTrip } from '../../trips/TripContext';
import { isNativeLocationSharing } from '../services/NativeLocationModule';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import { Link, Notice } from '../../../shared/components/ui';

const REFRESH_MS = 15_000;

export default function LiveLocationScreen() {
  const { trip } = useTrip();
  const onTrip = trip?.status === 'IN_PROGRESS';
  const [sharing, setSharing] = useState(false);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [place, setPlace] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [gpsOff, setGpsOff] = useState(false);
  const mounted = useRef(true);

  const read = useCallback(async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        setGpsOff(true);
        setError('Allow location access in Settings.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.BestForNavigation });
      if (!mounted.current) return;
      setLocation(loc);
      setError(null);
      setGpsOff(false);
      // The place name needs signal; without it the location is still good.
      const [a] = await Location.reverseGeocodeAsync(loc.coords).catch(() => []);
      if (mounted.current && a) setPlace(a.district || a.city || a.street || '');
    } catch (e: any) {
      if (!mounted.current) return;
      const off = /disabled|off|turned/i.test(e?.message ?? '');
      setGpsOff(off);
      setError(off ? 'Turn on location in Settings.' : 'Could not read your location.');
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const check = () => isNativeLocationSharing().then((s) => { if (mounted.current) setSharing(s); });
    check();
    const checker = setInterval(check, 3_000);
    read();
    const timer = setInterval(read, REFRESH_MS);
    return () => { mounted.current = false; clearInterval(timer); clearInterval(checker); };
  }, [read]);

  const openInMaps = () => {
    if (!location) return;
    const { latitude, longitude } = location.coords;
    const web = `https://www.google.com/maps?q=${latitude},${longitude}`;
    const url = Platform.OS === 'web' ? web : `geo:${latitude},${longitude}?q=${latitude},${longitude}`;
    Linking.openURL(url).catch(() => Linking.openURL(web));
  };

  const accuracy = location ? `${place ? 'a' : 'A'}ccurate to about ${Math.round(location.coords.accuracy ?? 0)} m` : '';

  return (
    <Screen back="My location"
      footer={location && !error ? <Button variant="quiet" icon="navigate" title="Open in Google Maps" onPress={openInMaps} /> : null}>
      {error ? (
        <>
          <Notice mood="calm" title="No location" sub={error} />
          {gpsOff && <Button title="Open Settings" onPress={() => Linking.openSettings()} />}
          <Link title="Try again" onPress={read} />
        </>
      ) : !location ? (
        <Notice mood="calm" title="Finding you" />
      ) : (
        <Notice mood="calm"
          title={!onTrip ? 'Location not shared' : sharing ? 'Sharing your location' : 'Waiting for signal'}
          sub={!onTrip ? 'It is shared only while you are on a trip.' : [place, accuracy].filter(Boolean).join(', ')} />
      )}
    </Screen>
  );
}
