import * as Location from 'expo-location';

/** Completing a delivery never waits longer than this for a fix. */
const WAIT_MS = 8000;

/** Where the phone is now, or null. It asks for permission if needed and never throws. */
export async function handoverPosition(): Promise<Location.LocationObjectCoords | null> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return null;
    const fix = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), WAIT_MS)),
    ]);
    // Without a fresh fix, one from the last minute is still the doorstep.
    return (fix ?? await Location.getLastKnownPositionAsync({ maxAge: 60_000 }))?.coords ?? null;
  } catch {
    return null;
  }
}
