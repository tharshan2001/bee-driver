import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api from '../../core/api/client';
import { cacheData, getCachedData } from '../../core/storage/storage';
import type { Alert, DriverDelivery } from '../../core/api/types';
import type { Trip } from './types';

/** What was finished last, kept on the phone: the server has no list of past trips for this app. */
export interface LastTrip { name: string; delivered: number; failed: number; km: number | null }

interface Data { trip: Trip | null; deliveries: DriverDelivery[] }

interface TripState extends Data {
  loading: boolean;
  error: string | null;
  name: string;
  unread: number;
  lastTrip: LastTrip | null;
  refresh: () => Promise<void>;
  saveLastTrip: (t: LastTrip) => void;
}

const TripContext = createContext<TripState | undefined>(undefined);

const EMPTY: Data = { trip: null, deliveries: [] };

async function load(): Promise<Data> {
  const res = await api.get('/driver/trips/available');
  const trips: Trip[] = res.data?.data ?? [];
  // The office starts a trip; until then the app has nothing to show for it.
  const trip = trips.find((t) => t.status === 'IN_PROGRESS' || t.status === 'ADMIN_COMPLETED') ?? null;
  if (!trip) return EMPTY;

  // Deliveries only exist for the app once the trip has started.
  const page = await api.get('/driver/deliveries', { params: { page: 0, size: 200 } });
  return { trip, deliveries: page.data?.data?.content ?? [] };
}

export function TripProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Data>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [unread, setUnread] = useState(0);
  const [lastTrip, setLastTrip] = useState<LastTrip | null>(null);
  const latest = useRef(0);


  const refresh = useCallback(async () => {
    const run = ++latest.current;
    // The name and the alerts dot are extras: neither holds up the trip.
    api.get('/driver/dashboard').then((r) => setName(r.data?.data?.driverName?.split(' ')[0] ?? '')).catch(() => {});
    api.get('/alerts').then((r) => {
      const raw = r.data?.data;
      const list: Alert[] = Array.isArray(raw) ? raw : raw?.content ?? [];
      setUnread(list.filter((a) => !a.read).length);
    }).catch(() => {});
    try {
      const next = await load();
      if (run !== latest.current) return;
      setData(next);
      setError(null);
      cacheData('trip', next);
    } catch (err: any) {
      if (run !== latest.current) return;
      // Out of signal: show what was there last time.
      const cached = await getCachedData<Data>('trip');
      if (cached) setData(cached.trip?.status === 'IN_PROGRESS' || cached.trip?.status === 'ADMIN_COMPLETED' ? cached : EMPTY);
      setError(cached ? null : err?.response?.data?.message || err?.message || 'Could not load your trip');
    } finally {
      if (run === latest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    getCachedData<LastTrip>('last-trip').then(setLastTrip).catch(() => {});
    refresh();
  }, [refresh]);

  const saveLastTrip = useCallback((t: LastTrip) => {
    setLastTrip(t);
    cacheData('last-trip', t);
  }, []);

  const value = useMemo(
    () => ({ ...data, loading, error, name, unread, lastTrip, refresh, saveLastTrip }),
    [data, loading, error, name, unread, lastTrip, refresh, saveLastTrip],
  );
  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip() {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error('useTrip must be used within TripProvider');
  return ctx;
}
