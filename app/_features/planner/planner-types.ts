export const SERVICE_TYPES = [
  'Home cleaning',
  'Office cleaning',
  'Deep cleaning',
  'Move-in / move-out',
  'Window cleaning',
  'Post-construction',
] as const;

export const MAX_RECURRING_WEEKS = 52;

export type ServiceType = (typeof SERVICE_TYPES)[number];

export interface Worker {
  id: string;
  name: string;
  role: string;
}

export interface Shift {
  id: string;
  workerId: string | null;
  date: string;
  startTime: string;
  endTime: string;
  siteName: string;
  address: string;
  serviceType: ServiceType;
  notes: string;
  recurrenceSeriesId?: string;
  recurrenceWeeks?: number;
}

export type WorkerDetails = Pick<Worker, 'name' | 'role'>;
export type ShiftDetails = Omit<Shift, 'id'>;

export interface StoredShift extends Omit<Shift, 'siteName' | 'address' | 'serviceType'> {
  siteName?: string;
  address?: string;
  serviceType?: ServiceType;
}

export interface StoredPlannerData {
  workers: Worker[];
  shifts: StoredShift[];
}

export interface PlannerData {
  workers: Worker[];
  shifts: Shift[];
}
