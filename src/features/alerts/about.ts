import type { Alert } from '../../core/api/types';

const words = (a: Alert) => `${a.type} ${a.title}`.toLowerCase();

/** Something was turned down or did not happen, so it needs a look. */
export const isBadNews = (a: Alert) => /reject|fail|cancel|suspended/.test(words(a).replace('unsuspended', ''));

/** The tab an alert is about, if there is one. */
export function aboutTab(a: Alert): 'Expenses' | 'Trip' | null {
  if (words(a).includes('expense')) return 'Expenses';
  return /deliver|order|trip/.test(words(a)) ? 'Trip' : null;
}
