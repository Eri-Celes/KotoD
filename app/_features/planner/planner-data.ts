import { addWeeksToDate, getWeekDates, toDateInputValue } from './date-utils';
import {
  MAX_RECURRING_WEEKS,
  SERVICE_TYPES,
  type PlannerData,
  type Shift,
  type StoredPlannerData,
  type Worker,
} from './planner-types';

export const STORAGE_KEY = 'shift-planner-data-v1';

export function createId(): string {
  return crypto.randomUUID();
}

export function createStarterData(): PlannerData {
  const workers: Worker[] = [
    { id: 'worker-1', name: 'Amina Hassan', role: 'Team lead' },
    { id: 'worker-2', name: 'Ben Carter', role: 'Home cleaning' },
    { id: 'worker-3', name: 'Sofia Nguyen', role: 'Office cleaning' },
    { id: 'worker-4', name: 'Luca Rossi', role: 'Window cleaning' },
  ];
  const weekDays = getWeekDates(new Date());
  const shifts: Shift[] = [
    {
      id: 'shift-1',
      workerId: workers[0].id,
      date: toDateInputValue(weekDays[0]),
      startTime: '08:00', endTime: '12:00',
      siteName: 'Harborview Dental',
      address: '18 Harbor Way', serviceType: 'Office cleaning',
      notes: 'Collect the entry fob from reception.',
    },
    {
      id: 'shift-2',
      workerId: workers[1].id,
      date: toDateInputValue(weekDays[0]),
      startTime: '13:00', endTime: '16:00',
      siteName: 'Willow Creek Apartments',
      address: '42 Garden Lane, Apt 2B', serviceType: 'Home cleaning',
      notes: 'Please bring the pet-safe products.',
    },
    {
      id: 'shift-3',
      workerId: workers[2].id,
      date: toDateInputValue(weekDays[1]),
      startTime: '07:00', endTime: '11:00',
      siteName: 'Northstar Legal',
      address: '225 King Street', serviceType: 'Office cleaning',
      notes: 'Alarm code is in the secure staff app.',
    },
    {
      id: 'shift-4',
      workerId: workers[3].id,
      date: toDateInputValue(weekDays[2]),
      startTime: '09:00', endTime: '13:00',
      siteName: 'Maple House',
      address: '7 Maple Crescent', serviceType: 'Window cleaning',
      notes: 'Use rear access for the garden windows.',
    },
    {
      id: 'shift-5',
      workerId: workers[0].id,
      date: toDateInputValue(weekDays[3]),
      startTime: '08:30', endTime: '12:30',
      siteName: 'Studio Fern',
      address: '90 Market Road', serviceType: 'Deep cleaning',
      notes: 'Focus on the kitchen and staff room.',
    },
    {
      id: 'shift-6',
      workerId: null,
      date: toDateInputValue(weekDays[4]),
      startTime: '10:00', endTime: '14:00',
      siteName: 'Oak & Ivy Residence',
      address: '5 Oak Avenue', serviceType: 'Move-in / move-out',
      notes: 'New client visit - cleaner to be assigned.',
    },
  ];

  return { workers, shifts };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isStoredPlannerData(value: unknown): value is StoredPlannerData {
  if (!isRecord(value)) return false;
  if (!Array.isArray(value.workers) || !Array.isArray(value.shifts)) return false;

  const validWorkers = value.workers.every(
    (worker: unknown) =>
      isRecord(worker) &&
      typeof worker.id === 'string' &&
      typeof worker.name === 'string' &&
      typeof worker.role === 'string',
  );
  const validShifts = value.shifts.every(
    (shift: unknown) =>
      isRecord(shift) &&
      typeof shift.id === 'string' &&
      (typeof shift.workerId === 'string' || shift.workerId === null) &&
      typeof shift.date === 'string' &&
      typeof shift.startTime === 'string' &&
      typeof shift.endTime === 'string' &&
      typeof shift.notes === 'string' &&
      (shift.siteName === undefined || typeof shift.siteName === 'string') &&
      (shift.address === undefined || typeof shift.address === 'string') &&
      (shift.serviceType === undefined ||
        SERVICE_TYPES.some((serviceType) => serviceType === shift.serviceType)) &&
      ((shift.recurrenceSeriesId === undefined && shift.recurrenceWeeks === undefined) ||
        (typeof shift.recurrenceSeriesId === 'string' &&
          shift.recurrenceSeriesId.length > 0 &&
          typeof shift.recurrenceWeeks === 'number' &&
          Number.isInteger(shift.recurrenceWeeks) &&
          shift.recurrenceWeeks >= 1 &&
          shift.recurrenceWeeks <= MAX_RECURRING_WEEKS)),
  );

  return validWorkers && validShifts;
}

export function normalizePlannerData(data: StoredPlannerData): PlannerData {
  const shifts = data.shifts.map((shift) => ({
    ...shift,
    siteName: shift.siteName?.trim() || 'Client site',
    address: shift.address ?? '',
    serviceType: shift.serviceType ?? 'Home cleaning',
  }));

  return {
    workers: data.workers,
    shifts: restoreLegacyRecurrenceMetadata(shifts),
  };
}

function restoreLegacyRecurrenceMetadata(shifts: Shift[]): Shift[] {
  const groups = new Map<string, Shift[]>();
  const metadataById = new Map<
    string,
    Pick<Shift, 'recurrenceSeriesId' | 'recurrenceWeeks'>
  >();

  for (const shift of shifts) {
    if (shift.recurrenceSeriesId || shift.recurrenceWeeks) continue;
    const key = JSON.stringify([
      shift.workerId,
      shift.startTime,
      shift.endTime,
      shift.siteName,
      shift.address,
      shift.serviceType,
      shift.notes,
    ]);
    const group = groups.get(key) ?? [];
    group.push(shift);
    groups.set(key, group);
  }

  function saveWeeklyRun(run: Shift[]) {
    if (run.length < 2 || run.length > MAX_RECURRING_WEEKS) return;
    const recurrenceSeriesId = createId();
    run.forEach((shift, index) => {
      metadataById.set(shift.id, {
        recurrenceSeriesId,
        recurrenceWeeks: run.length - index,
      });
    });
  }

  for (const group of groups.values()) {
    const sorted = [...group].sort((a, b) => a.date.localeCompare(b.date));
    if (new Set(sorted.map((shift) => shift.date)).size !== sorted.length) continue;

    let run: Shift[] = [];
    for (const shift of sorted) {
      const previous = run[run.length - 1];
      if (!previous || shift.date === addWeeksToDate(previous.date, 1)) {
        run.push(shift);
      } else {
        saveWeeklyRun(run);
        run = [shift];
      }
    }
    saveWeeklyRun(run);
  }

  const recurringGroups = new Map<string, Shift[]>();
  for (const shift of shifts) {
    if (!shift.recurrenceSeriesId || shift.recurrenceWeeks === undefined) continue;
    const group = recurringGroups.get(shift.recurrenceSeriesId) ?? [];
    group.push(shift);
    recurringGroups.set(shift.recurrenceSeriesId, group);
  }

  for (const group of recurringGroups.values()) {
    const sorted = [...group].sort((a, b) => a.date.localeCompare(b.date));
    const totalWeeks = sorted[0].recurrenceWeeks;
    if (!totalWeeks || !sorted.every((shift) => shift.recurrenceWeeks === totalWeeks)) {
      continue;
    }

    const startTime = new Date(`${sorted[0].date}T12:00:00`).getTime();
    for (const shift of sorted) {
      const shiftTime = new Date(`${shift.date}T12:00:00`).getTime();
      const weekOffset = Math.round((shiftTime - startTime) / (7 * 24 * 60 * 60 * 1000));
      if (!Number.isFinite(weekOffset) || weekOffset < 0) continue;
      metadataById.set(shift.id, {
        recurrenceSeriesId: shift.recurrenceSeriesId,
        recurrenceWeeks: Math.max(1, totalWeeks - weekOffset),
      });
    }
  }

  return shifts.map((shift) => ({
    ...shift,
    ...metadataById.get(shift.id),
  }));
}
