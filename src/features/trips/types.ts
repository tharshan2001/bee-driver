export interface Trip {
  id: string;
  name: string;
  startDate?: string;
  /** ADMIN_COMPLETED: the office has confirmed it, so it can be finished. DONE is final. */
  status: 'PLANNED' | 'IN_PROGRESS' | 'ADMIN_COMPLETED' | 'DONE' | 'CANCELLED';
  /** What the office wrote about the trip. */
  notes?: string;
  mileageKm?: number | null;
  startMeterKm?: number | null;
  endMeterKm?: number | null;
  /** The driver endpoints leave these at zero today; treat zero as unknown. */
  orderCount?: number;
  outstandingAmount?: number | null;
  expenses?: { id: string; amount: number; status?: string }[];
}
