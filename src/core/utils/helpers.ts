export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 365) return `${Math.floor(days / 365)}y ago`;
  if (days > 30) return `${Math.floor(days / 30)}mo ago`;
  if (days > 7) return `${Math.floor(days / 7)}w ago`;
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'just now';
}

import { colors } from '../../shared/theme';

export function getStatusColor(status: string): string {
  const map: Record<string, string> = {
    PENDING: colors.textMuted,
    ASSIGNED: colors.success,
    PICKED_UP: colors.warning,
    IN_TRANSIT: colors.warning,
    DELIVERED: colors.success,
    FAILED: colors.danger,
    FAILED_PERMANENT: colors.danger,
    APPROVED: colors.success,
    REJECTED: colors.danger,
  };
  return map[status.toUpperCase()] || colors.textMuted;
}

/** LKR 8,500.00 */
export function formatMoney(amount: number): string {
  const [whole, cents] = Math.abs(amount).toFixed(2).split('.');
  return `${amount < 0 ? '-' : ''}LKR ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cents}`;
}

/** 4500 → "4,500"; cents only when there are some. */
export function formatAmount(amount: number): string {
  return formatMoney(amount).replace('LKR ', '').replace(/\.00$/, '');
}
