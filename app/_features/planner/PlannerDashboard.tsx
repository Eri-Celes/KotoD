'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import CalendarView from './CalendarView';
import { addWeeksToDate, getWeekDates, toDateInputValue } from './date-utils';
import {
  STORAGE_KEY,
  createId,
  createStarterData,
  isStoredPlannerData,
  normalizePlannerData,
} from './planner-data';
import ShiftListEditor from './ShiftListEditor';
import {
  type PlannerData,
  type Shift,
  type ShiftDetails,
  type Worker,
  type WorkerDetails,
} from './planner-types';
import WorkerList from './WorkerList';

export default function HomePage() {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [weekDate, setWeekDate] = useState(() => new Date(0));
  const [todayDate, setTodayDate] = useState(() => new Date(0));
  const [isReady, setIsReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [storageNotice, setStorageNotice] = useState('');
  const [newShiftDate, setNewShiftDate] = useState<string | null>(null);
  const [editShiftId, setEditShiftId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const now = new Date();
      setWeekDate(now);
      setTodayDate(now);
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (isStoredPlannerData(parsed)) {
            const plannerData = normalizePlannerData(parsed);
            setWorkers(plannerData.workers);
            setShifts(plannerData.shifts);
          } else {
            setStorageNotice('Saved schedule data was invalid. A fresh demo schedule was loaded.');
            const starterData = createStarterData();
            setWorkers(starterData.workers);
            setShifts(starterData.shifts);
          }
        } else {
          const starterData = createStarterData();
          setWorkers(starterData.workers);
          setShifts(starterData.shifts);
        }
      } catch {
        setStorageAvailable(false);
        setStorageNotice('Browser storage is unavailable. Changes will not persist after reloading.');
        const starterData = createStarterData();
        setWorkers(starterData.workers);
        setShifts(starterData.shifts);
      }
      setIsReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isReady || !storageAvailable) return;
    let timer: number | undefined;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ workers, shifts } satisfies PlannerData),
      );
    } catch {
      timer = window.setTimeout(() => {
        setStorageAvailable(false);
        setStorageNotice('Could not save your schedule in browser storage. Changes may not persist.');
      }, 0);
    }
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [isReady, shifts, storageAvailable, workers]);

  const weekShifts = useMemo(() => {
    const weekDates = new Set(getWeekDates(weekDate).map(toDateInputValue));
    return shifts.filter((shift) => weekDates.has(shift.date));
  }, [shifts, weekDate]);
  const unassignedJobs = weekShifts.filter((shift) => !shift.workerId).length;

  function handleAddWorker(details: WorkerDetails) {
    setWorkers((current) => [...current, { id: createId(), ...details }]);
  }

  function handleEditWorker(updatedWorker: Worker) {
    setWorkers((current) =>
      current.map((worker) => (worker.id === updatedWorker.id ? updatedWorker : worker)),
    );
  }

  function handleRemoveWorker(id: string) {
    setWorkers((current) => current.filter((worker) => worker.id !== id));
    setShifts((current) =>
      current.map((shift) =>
        shift.workerId === id ? { ...shift, workerId: null } : shift,
      ),
    );
  }

  function handleAddShift(details: ShiftDetails, weeks: number) {
    const recurrenceSeriesId = weeks > 1 ? createId() : undefined;
    const occurrences = Array.from(
      { length: weeks },
      (_, index) => ({
        id: createId(),
        ...details,
        date: addWeeksToDate(details.date, index),
        ...(recurrenceSeriesId
          ? { recurrenceSeriesId, recurrenceWeeks: weeks - index }
          : {}),
      }),
    );
    setShifts((current) => [...current, ...occurrences]);
    setNewShiftDate(null);
    setEditShiftId(null);
  }

  function handleEditShift(updatedShift: Shift, weeks: number | null) {
    const existingShift = shifts.find((shift) => shift.id === updatedShift.id);
    const recurrenceSeriesId = weeks
      ? existingShift?.recurrenceSeriesId ?? createId()
      : undefined;
    const editedShift = {
      ...updatedShift,
      recurrenceSeriesId,
      recurrenceWeeks: weeks ?? undefined,
    };
    const existingDates = new Set(
      shifts
        .filter(
          (shift) =>
            shift.id !== updatedShift.id &&
            shift.recurrenceSeriesId === recurrenceSeriesId,
        )
        .map((shift) => shift.date),
    );
    const newOccurrences = weeks && recurrenceSeriesId
      ? Array.from({ length: weeks - 1 }, (_, index) => ({
          ...editedShift,
          id: createId(),
          date: addWeeksToDate(updatedShift.date, index + 1),
          recurrenceWeeks: weeks - index - 1,
        })).filter((shift) => !existingDates.has(shift.date))
      : [];

    setShifts((current) => [
      ...current.map((shift) => (shift.id === updatedShift.id ? editedShift : shift)),
      ...newOccurrences,
    ]);
    setEditShiftId(null);
    setNewShiftDate(null);
  }

  function handleRemoveShift(id: string) {
    setShifts((current) => current.filter((shift) => shift.id !== id));
    if (editShiftId === id) setEditShiftId(null);
  }

  function clearShiftRequest() {
    setNewShiftDate(null);
    setEditShiftId(null);
  }

  function changeWeek(offset: number) {
    if (offset === 0) {
      setWeekDate(new Date());
      return;
    }
    setWeekDate((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + offset * 7);
      return next;
    });
  }

  function openNewShift(date: string) {
    setEditShiftId(null);
    setNewShiftDate(date);
    window.setTimeout(() => {
      document.getElementById('shift-date')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 0);
  }

  function openEditShift(id: string) {
    setNewShiftDate(null);
    setEditShiftId(id);
    window.setTimeout(() => {
      document.getElementById('shift-date')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 0);
  }

  const defaultShiftDate =
    newShiftDate ?? (editShiftId ? shifts.find((shift) => shift.id === editShiftId)?.date : undefined) ??
    toDateInputValue(weekDate);

  return (
    <main className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Shiftwise home">
          <span className="brand-mark" aria-hidden="true">K</span>
          <span>KotovaDemo</span>
        </Link>
      </header>

      <div className="dashboard">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">OPERATIONS / WEEKLY PLAN</p>
            <h1>Cleaning schedules</h1>
            <p className="welcome-copy">
              Coordinate client visits, assign your crew, and keep every site detail in one place.
            </p>
          </div>
          <div className="welcome-date">
            <span>Today</span>
            <strong>
              {isReady
                ? new Intl.DateTimeFormat('en', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  }).format(todayDate)
                : 'Loading schedule...'}
            </strong>
          </div>
        </section>

        {storageNotice && (
          <p className="storage-notice" role="status">{storageNotice}</p>
        )}

        <section className="stats-grid" aria-label="Schedule summary">
          <article className="stat-card">
            <div>
              <span className="stat-label">Cleaners</span>
              <strong className="stat-value">{isReady ? workers.length : '—'}</strong>
            </div>
          </article>
          <article className="stat-card">
            <div>
              <span className="stat-label">Jobs this week</span>
              <strong className="stat-value">{isReady ? weekShifts.length : '—'}</strong>
            </div>
          </article>
          <article className="stat-card">
            <div>
              <span className="stat-label">Jobs left to assign</span>
              <strong className="stat-value">{isReady ? unassignedJobs : '—'}</strong>
            </div>
          </article>
        </section>

        {isReady ? (
          <CalendarView
            shifts={shifts}
            workers={workers}
            weekDate={weekDate}
            today={toDateInputValue(todayDate)}
            onWeekChange={changeWeek}
            onAddShift={openNewShift}
            onEditShift={openEditShift}
          />
        ) : (
          <div className="calendar-loading" role="status">Loading your schedule...</div>
        )}

        {isReady && <div className="management-grid">
          <WorkerList
            workers={workers}
            onAdd={handleAddWorker}
            onEdit={handleEditWorker}
            onRemove={handleRemoveWorker}
          />
          <ShiftListEditor
            shifts={shifts}
            workers={workers}
            defaultDate={defaultShiftDate}
            createDate={newShiftDate}
            editShiftId={editShiftId}
            onClearRequest={clearShiftRequest}
            onAdd={handleAddShift}
            onEdit={handleEditShift}
            onRemove={handleRemoveShift}
          />
        </div>}

        <footer className="app-footer">
          <span>KotovaDemo</span>
          <span>Your schedule is saved in this browser.</span>
        </footer>
      </div>
    </main>
  );
}
