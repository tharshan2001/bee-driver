import type { DriverDelivery } from '../../core/api/types';
import { splitAddress } from '../deliveries/address';

export const statusOf = (d: DriverDelivery) => (d.status ?? '').toUpperCase();
export const areaOf = (d: DriverDelivery) => splitAddress(d.customer?.address, d.customer?.district).area || 'Other';
export const owedBy = (d: DriverDelivery) => Math.max(0, d.orderInfo?.outstanding ?? 0);

/** The round at a glance. The server sends the most recently changed delivery first. */
export function summarise(deliveries: DriverDelivery[]) {
  const delivered = deliveries.filter((d) => statusOf(d) === 'DELIVERED');
  const failed = deliveries.filter((d) => statusOf(d).startsWith('FAILED'));
  const left = deliveries.filter((d) => !delivered.includes(d) && !failed.includes(d));
  const toLoad = left.filter((d) => statusOf(d) === 'ASSIGNED');
  return {
    delivered,
    failed,
    left,
    done: delivered.length + failed.length,
    total: deliveries.length,
    toCollect: left.reduce((sum, d) => sum + owedBy(d), 0),
    toLoad,
    /** Nothing has left yet: loading up is the only job. */
    nothingLoaded: left.length > 0 && delivered.length + failed.length === 0 && toLoad.length === left.length,
    onWay: left.find((d) => statusOf(d) === 'IN_TRANSIT'),
  };
}

export const plural = (n: number, one: string, many = `${one.replace(/y$/, 'ie')}s`) => `${n} ${n === 1 ? one : many}`;
