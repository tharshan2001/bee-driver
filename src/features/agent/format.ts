import { formatAmount } from '../../core/utils/helpers';
import type { Order, Product } from './api';

export const lkr = (amount: number) => `LKR ${formatAmount(amount)}`;
export const priceOf = (p: Product) => p.effectivePrice ?? p.price;
/** Whole units that can still be sold; undefined when the server does not count stock for it. */
export const stockOf = (p: Product) => {
  const left = p.inventory?.availableQuantity;
  if (p.inStock === false) return 0;
  return left === undefined || left === null ? undefined : Math.max(0, Math.floor(left));
};
export const percentOff = (p: Product) =>
  priceOf(p) < p.price ? Math.round((1 - priceOf(p) / p.price) * 100) : 0;

export type Stage = { label: string; tone: 'ok' | 'bad' | 'busy' | 'plain' };

/** Where the order has got to, in one word or two. */
export function stageOf(o: Order): Stage {
  if (o.status === 'CANCELLED') return { label: 'Cancelled', tone: 'bad' };
  if (o.status === 'RETURNED' || o.status === 'RETURN_EXCHANGE') return { label: 'Returned', tone: 'bad' };
  if (o.status === 'DELIVERED' || o.deliveryStatus === 'DELIVERED') return { label: 'Delivered', tone: 'ok' };
  if (o.status === 'FAILED' || o.deliveryStatus === 'FAILED' || o.deliveryStatus === 'FAILED_PERMANENT') {
    return { label: 'Not delivered', tone: 'bad' };
  }
  if (o.status === 'SHIPPED' || o.deliveryStatus === 'PICKED_UP' || o.deliveryStatus === 'IN_TRANSIT') {
    return { label: 'On the way', tone: 'busy' };
  }
  if (o.status === 'PENDING') return { label: 'Order placed', tone: 'plain' };
  return { label: 'Being packed', tone: 'plain' };
}
