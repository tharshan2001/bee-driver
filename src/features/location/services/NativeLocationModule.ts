import { NativeModules, Platform } from 'react-native';

const { NativeLocation } = NativeModules;

// The service sends to the same server as the rest of the app.
const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

/** https://host/api -> wss://host/raw-ws/driver (http -> ws). */
export function locationSocketUrl(apiUrl: string): string {
  return apiUrl ? `${apiUrl.replace(/\/api$/, '').replace(/^http/, 'ws')}/raw-ws/driver` : '';
}

export interface LocationResult {
  latitude: number;
  longitude: number;
  accuracy?: number;
  bearing?: number;
  speed?: number;
  altitude?: number;
  timestamp: number;
}

export interface NativeLocationModule {
  start(authToken: string, apiUrl: string, wsUrl: string): Promise<boolean>;
  stop(): Promise<boolean>;
  isActive(): Promise<boolean>;
  isSharing(): Promise<boolean>;
  isBackgroundRestricted(): Promise<boolean>;
  getLastLocation(): Promise<LocationResult | null>;
  setDriverId(driverId: string): Promise<boolean>;
}

const Impl: NativeLocationModule = {
  start: (authToken: string, apiUrl: string, wsUrl: string) =>
    NativeLocation?.start(authToken, apiUrl, wsUrl) ?? Promise.reject(new Error('Native module not available')),
  stop: () =>
    NativeLocation?.stop() ?? Promise.reject(new Error('Native module not available')),
  isActive: () =>
    NativeLocation?.isActive() ?? Promise.resolve(false),
  isSharing: () =>
    NativeLocation?.isSharing() ?? Promise.resolve(false),
  isBackgroundRestricted: () =>
    NativeLocation?.isBackgroundRestricted() ?? Promise.resolve(false),
  getLastLocation: () =>
    (NativeLocation?.getLastLocation() ?? Promise.resolve(null)) as Promise<LocationResult | null>,
  setDriverId: (id: string) =>
    NativeLocation?.setDriverId(id) ?? Promise.reject(new Error('Native module not available')),
};

export const startNativeLocation = async (authToken: string): Promise<boolean> => {
  if (Platform.OS !== 'android') return false;
  try {
    return await Impl.start(authToken, API_URL, locationSocketUrl(API_URL));
  } catch (e) {
    if (__DEV__) console.warn('[NativeLocation] start failed:', e);
    throw e;
  }
};

export const stopNativeLocation = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') return false;
  try {
    return await Impl.stop();
  } catch (e) {
    if (__DEV__) console.warn('[NativeLocation] stop failed:', e);
    return false;
  }
};

export const isNativeLocationActive = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') return false;
  try {
    return await Impl.isActive();
  } catch (e) {
    return false;
  }
};

/** True when a position has reached the server in the last half minute. */
export const isNativeLocationSharing = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') return false;
  try {
    return await Impl.isSharing();
  } catch (e) {
    return false;
  }
};

export const isBackgroundRestricted = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') return false;
  try {
    return await Impl.isBackgroundRestricted();
  } catch (e) {
    return false;
  }
};

export const getLastNativeLocation = async (): Promise<LocationResult | null> => {
  if (Platform.OS !== 'android') return null;
  try {
    return await Impl.getLastLocation();
  } catch (e) {
    return null;
  }
};

export const setNativeDriverId = async (driverId: string): Promise<boolean> => {
  if (Platform.OS !== 'android') return false;
  try {
    return await Impl.setDriverId(driverId);
  } catch (e) {
    if (__DEV__) console.warn('[NativeLocation] setDriverId failed:', e);
    return false;
  }
};
