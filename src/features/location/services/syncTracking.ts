import api from '../../../core/api/client';
import type { Trip } from '../../trips/types';
import { stopNativeLocation } from './NativeLocationModule';

/** For a push that arrives with the app closed: stop sharing if no trip is in progress any more. */
export async function stopIfNoTrip() {
  const res = await api.get('/driver/trips/available');
  const trips: Trip[] = res.data?.data ?? [];
  if (!trips.some((t) => t.status === 'IN_PROGRESS')) await stopNativeLocation();
}
