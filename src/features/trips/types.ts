export interface Trip {
  id: string;
  name: string;
  startDate?: string;
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  /** What the office wrote about the trip. */
  notes?: string;
  mileageKm?: number | null;
  /** The driver endpoints leave these at zero today; treat zero as unknown. */
  orderCount?: number;
  outstandingAmount?: number | null;
  expenses?: { id: string; amount: number; status?: string }[];
}
