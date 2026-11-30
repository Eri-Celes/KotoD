import { useEffect, useState } from 'react';
import type { Shift, ShiftDetails, Worker } from './planner-types';
import ShiftForm from './ShiftForm';

interface ShiftListEditorProps {
  shifts: Shift[];
  workers: Worker[];
  defaultDate: string;
  createDate: string | null;
  editShiftId: string | null;
  onClearRequest: () => void;
  onAdd: (shift: ShiftDetails, weeks: number) => void;
  onEdit: (shift: Shift, weeks: number | null) => void;
  onRemove: (id: string) => void;
}

function formatShiftDate(date: string): string {
  return new Intl.DateTimeFormat('en', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${date}T12:00:00`));
}

export default function ShiftListEditor({
  shifts,
  workers,
  defaultDate,
  createDate,
  editShiftId,
  onClearRequest,
  onAdd,
  onEdit,
  onRemove,
}: ShiftListEditorProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!createDate) return;
    const timer = window.setTimeout(() => {
      setEditingId(null);
      setFormOpen(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [createDate]);

  useEffect(() => {
    if (!editShiftId) return;
    const shift = shifts.find((item) => item.id === editShiftId);
    if (!shift) return;

    const timer = window.setTimeout(() => {
      setEditingId(shift.id);
      setFormOpen(true);
      setSearchQuery('');
    }, 0);
    return () => window.clearTimeout(timer);
  }, [editShiftId, shifts]);

  function openNewShift() {
    setEditingId(null);
    setFormOpen(true);
    onClearRequest();
  }

  function startEditing(shift: Shift) {
    if (formOpen && editingId === shift.id) {
      closeForm();
      return;
    }

    setEditingId(shift.id);
    setFormOpen(true);
    onClearRequest();
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    onClearRequest();
  }

  const sortedShifts = [...shifts].sort((a, b) =>
    `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`),
  );
  const workerById = new Map(workers.map((worker) => [worker.id, worker]));
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredShifts = sortedShifts.filter((shift) => {
    if (!normalizedQuery) return true;
    const workerName = workerById.get(shift.workerId ?? '')?.name ?? '';
    return [shift.siteName, shift.address, workerName].some((value) =>
      value.toLowerCase().includes(normalizedQuery),
    );
  });
  const editingShift = shifts.find((shift) => shift.id === editingId);
  const shiftForm = formOpen && (
    <ShiftForm
      key={editingId ?? 'new'}
      shift={editingShift ?? null}
      initialDate={createDate ?? defaultDate}
      defaultWorkerId={createDate ? null : workers[0]?.id ?? null}
      workers={workers}
      onAdd={onAdd}
      onEdit={onEdit}
      onClose={closeForm}
    />
  );

  return (
    <section className="panel shifts-panel" aria-labelledby="shifts-heading">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">CLIENT VISITS</p>
          <h2 id="shifts-heading">Cleaning jobs</h2>
        </div>
        <button
          className="button button-primary button-small"
          type="button"
          onClick={openNewShift}
        >
          <span aria-hidden="true">+</span> Add job
        </button>
      </div>

      {formOpen && !editingId && shiftForm}

      <div className="field job-search">
        <label htmlFor="job-search">Search cleaning jobs</label>
        <input
          id="job-search"
          type="search"
          placeholder="Cleaner, client or address"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
        />
      </div>

      {sortedShifts.length === 0 ? (
        <p className="empty-state">No cleaning jobs yet. Add a client visit to get started.</p>
      ) : filteredShifts.length === 0 ? (
        <p className="empty-state" role="status">
          No cleaning jobs match: {searchQuery.trim()}
        </p>
      ) : (
        <div className="shift-list">
          {filteredShifts.map((shift) => {
            const worker = workerById.get(shift.workerId ?? '');
            const isUncovered = !worker;
            const isEditing = formOpen && editingId === shift.id;
            const siteName = shift.siteName.trim();
            const address = shift.address.trim();
            return (
              <article
                className={`shift-row${isUncovered ? ' is-uncovered' : ''}`}
                key={shift.id}
              >
                <div className="shift-date-marker">
                  <span>{formatShiftDate(shift.date).split(',')[0]}</span>
                  <strong>{new Date(`${shift.date}T12:00:00`).getDate()}</strong>
                </div>
                <div className="shift-row-main">
                  <div className="shift-job-heading">
                    <strong className={siteName ? undefined : 'missing-job-detail'}>
                      {siteName || 'Client/site name needed'}
                    </strong>
                  </div>
                  {isUncovered && (
                    <span className="coverage-badge missing-job-detail">
                      Missing cleaner
                    </span>
                  )}
                  <span className={address ? undefined : 'missing-job-detail'}>
                    {address || 'Missing address'}
                  </span>
                  <span>
                    {shift.serviceType} - {shift.startTime}-{shift.endTime}
                  </span>
                  {worker && <span>Assigned to {worker.name}</span>}
                  {shift.notes && <small>Notes: {shift.notes}</small>}
                </div>
                <div className="row-actions">
                  <button
                    className="icon-button"
                    type="button"
                    onClick={() => startEditing(shift)}
                    aria-label={
                      isEditing
                        ? `Close editing ${shift.serviceType} at ${shift.siteName} on ${shift.date}`
                        : `Edit ${shift.serviceType} at ${shift.siteName} on ${shift.date}`
                    }
                  >
                    {isEditing ? 'Close' : 'Edit'}
                  </button>
                  <button
                    className="icon-button danger-action"
                    type="button"
                    onClick={() => {
                      if (
                        !window.confirm(
                          `Delete the cleaning job at ${shift.siteName} on ${shift.date}? This cannot be undone.`,
                        )
                      ) {
                        return;
                      }
                      if (editingId === shift.id) closeForm();
                      onRemove(shift.id);
                    }}
                    aria-label={`Delete cleaning job at ${shift.siteName} on ${shift.date}`}
                  >
                    Delete
                  </button>
                </div>
                {formOpen && editingId === shift.id && shiftForm}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
