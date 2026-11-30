import { useState, type FormEvent } from 'react';
import {
  MAX_RECURRING_WEEKS,
  SERVICE_TYPES,
  type Shift,
  type ShiftDetails,
  type Worker,
} from './planner-types';
import FormField from './FormField';

interface ShiftFormProps {
  shift: Shift | null;
  initialDate: string;
  defaultWorkerId: string | null;
  workers: Worker[];
  onAdd: (shift: ShiftDetails, weeks: number) => void;
  onEdit: (shift: Shift, weeks: number | null) => void;
  onClose: () => void;
}

function emptyShift(date: string, workerId: string | null): ShiftDetails {
  return {
    date,
    startTime: '09:00',
    endTime: '17:00',
    workerId,
    siteName: '',
    address: '',
    serviceType: 'Home cleaning',
    notes: '',
  };
}

function getShiftDetails(shift: Shift): ShiftDetails {
  return {
    date: shift.date,
    startTime: shift.startTime,
    endTime: shift.endTime,
    workerId: shift.workerId,
    siteName: shift.siteName,
    address: shift.address,
    serviceType: shift.serviceType,
    notes: shift.notes,
  };
}

export default function ShiftForm({
  shift,
  initialDate,
  defaultWorkerId,
  workers,
  onAdd,
  onEdit,
  onClose,
}: ShiftFormProps) {
  const [draft, setDraft] = useState(() =>
    shift ? getShiftDetails(shift) : emptyShift(initialDate, defaultWorkerId),
  );
  const [repeatWeekly, setRepeatWeekly] = useState(
    Boolean(shift?.recurrenceSeriesId && shift.recurrenceWeeks !== undefined),
  );
  const [repeatWeeks, setRepeatWeeks] = useState(shift?.recurrenceWeeks ?? 4);
  const [error, setError] = useState('');
  const minimumRepeatWeeks = shift?.recurrenceSeriesId ? 1 : 2;

  function updateDraft<Key extends keyof ShiftDetails>(
    key: Key,
    value: ShiftDetails[Key],
  ) {
    setDraft((current: ShiftDetails) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.siteName.trim() || !draft.address.trim()) {
      setError('Add a client or site name and service address.');
      return;
    }
    if (draft.endTime <= draft.startTime) {
      setError('The end time must be later than the start time.');
      return;
    }
    if (
      repeatWeekly &&
      (!Number.isInteger(repeatWeeks) ||
        repeatWeeks < minimumRepeatWeeks ||
        repeatWeeks > MAX_RECURRING_WEEKS)
    ) {
      setError(
        `Choose between ${minimumRepeatWeeks} and ${MAX_RECURRING_WEEKS} weeks.`,
      );
      return;
    }

    const details = {
      ...draft,
      workerId:
        draft.workerId && workers.some((worker) => worker.id === draft.workerId)
          ? draft.workerId
          : null,
      siteName: draft.siteName.trim(),
      address: draft.address.trim(),
      notes: draft.notes.trim(),
    };

    if (shift) {
      onEdit({ id: shift.id, ...details }, repeatWeekly ? repeatWeeks : null);
    } else {
      onAdd(details, repeatWeekly ? repeatWeeks : 1);
    }
    onClose();
  }

  return (
    <form
      className={`shift-form${shift ? ' shift-form-inline' : ''}`}
      onSubmit={handleSubmit}
    >
      <div className="shift-form-title">
        <h3>{shift ? 'Edit cleaning job' : 'Schedule a cleaning job'}</h3>
        <button
          className="icon-button"
          type="button"
          onClick={onClose}
          aria-label="Close cleaning job form"
        >
          Close
        </button>
      </div>
      <div className="form-grid">
        <FormField id="shift-date" label="Service date">
          <input
            id="shift-date"
            type="date"
            required
            value={draft.date}
            onChange={(event) => updateDraft('date', event.target.value)}
          />
        </FormField>
        <FormField id="shift-worker" label="Assigned cleaner">
          <select
            id="shift-worker"
            value={draft.workerId ?? ''}
            onChange={(event) =>
              updateDraft('workerId', event.target.value || null)
            }
          >
            <option value="">Unassigned</option>
            {workers.map((worker) => (
              <option value={worker.id} key={worker.id}>
                {worker.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="shift-site" label="Client or site name">
          <input
            id="shift-site"
            required
            placeholder="e.g. Riverside Offices"
            value={draft.siteName}
            onChange={(event) => updateDraft('siteName', event.target.value)}
          />
        </FormField>
        <FormField id="shift-service" label="Cleaning service">
          <select
            id="shift-service"
            value={draft.serviceType}
            onChange={(event) => {
              const serviceType = SERVICE_TYPES.find(
                (item) => item === event.target.value,
              );
              if (serviceType) updateDraft('serviceType', serviceType);
            }}
          >
            {SERVICE_TYPES.map((serviceType) => (
              <option value={serviceType} key={serviceType}>
                {serviceType}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="shift-address" label="Service address" full>
          <input
            id="shift-address"
            required
            autoComplete="street-address"
            placeholder="Street address, city"
            value={draft.address}
            onChange={(event) => updateDraft('address', event.target.value)}
          />
        </FormField>
        <FormField id="shift-start" label="Arrival time">
          <input
            id="shift-start"
            type="time"
            required
            value={draft.startTime}
            onChange={(event) => updateDraft('startTime', event.target.value)}
          />
        </FormField>
        <FormField id="shift-end" label="Finish time">
          <input
            id="shift-end"
            type="time"
            required
            value={draft.endTime}
            onChange={(event) => updateDraft('endTime', event.target.value)}
          />
        </FormField>
        <FormField id="shift-notes" label={<>Notes <span>Optional</span></>} full>
          <input
            id="shift-notes"
            placeholder="e.g. Key safe at the side entrance"
            value={draft.notes}
            onChange={(event) => updateDraft('notes', event.target.value)}
          />
        </FormField>
        <div
          className={`recurrence-control field-full${repeatWeekly ? ' is-repeating' : ''}`}
        >
          <FormField id="repeat-weekly" label="Repeat this job weekly">
            <input
              id="repeat-weekly"
              type="checkbox"
              checked={repeatWeekly}
              onChange={(event) => setRepeatWeekly(event.target.checked)}
            />
          </FormField>
          {repeatWeekly && (
            <FormField
              id="repeat-weeks"
              label={
                shift
                  ? 'Weeks remaining (including this job)'
                  : 'Total weeks (including this visit)'
              }
            >
              <input
                id="repeat-weeks"
                type="number"
                min={minimumRepeatWeeks}
                max={MAX_RECURRING_WEEKS}
                step={1}
                required
                value={repeatWeeks}
                onChange={(event) => setRepeatWeeks(Number(event.target.value))}
              />
            </FormField>
          )}
          {shift && (
            <p className="recurrence-note field-full">
              When enabled, adds future weekly visits from this date; all other jobs remain unchanged.
            </p>
          )}
        </div>
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="form-actions">
        <button className="button button-primary button-small" type="submit">
          {shift ? 'Save changes' : 'Add to schedule'}
        </button>
        <button
          className="button button-quiet button-small"
          type="button"
          onClick={onClose}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
