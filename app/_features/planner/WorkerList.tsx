import { useState, type FormEvent } from 'react';
import type { Worker, WorkerDetails } from './planner-types';
import FormField from './FormField';

interface WorkerListProps {
  workers: Worker[];
  onAdd: (worker: WorkerDetails) => void;
  onEdit: (worker: Worker) => void;
  onRemove: (id: string) => void;
}

export default function WorkerList({
  workers,
  onAdd,
  onEdit,
  onRemove,
}: WorkerListProps) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  function resetForm() {
    setName('');
    setRole('');
    setEditingId(null);
    setError('');
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const details = { name: name.trim(), role: role.trim() };

    if (!details.name || !details.role) {
      setError('Add a name and a role to continue.');
      return;
    }

    if (editingId) {
      onEdit({ id: editingId, ...details });
    } else {
      onAdd(details);
    }
    resetForm();
  }

  function startEditing(worker: Worker) {
    setName(worker.name);
    setRole(worker.role);
    setEditingId(worker.id);
    setError('');
  }

  return (
    <section className="panel" aria-labelledby="team-heading">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">FIELD TEAM</p>
          <h2 id="team-heading">Cleaning crew</h2>
        </div>
        <span className="count-badge">{workers.length}</span>
      </div>

      <form className="worker-form" onSubmit={handleSubmit}>
        <FormField id="worker-name" label="Cleaner name">
          <input
            id="worker-name"
            autoComplete="name"
            placeholder="e.g. Alex Morgan"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </FormField>
        <FormField id="worker-role" label="Role or specialty">
          <input
            id="worker-role"
            placeholder="e.g. Deep cleaning"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          />
        </FormField>
        {error && <p className="form-error">{error}</p>}
        <div className="form-actions">
          <button className="button button-primary button-small" type="submit">
            {editingId ? 'Save changes' : 'Add cleaner'}
          </button>
          {editingId && (
            <button
              className="button button-quiet button-small"
              type="button"
              onClick={resetForm}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="worker-list">
        {workers.length === 0 ? (
          <p className="empty-state">Add your first cleaner above.</p>
        ) : (
          workers.map((worker, index) => (
            <article className="worker-row" key={worker.id}>
              <div className={`avatar avatar-${index % 5}`} aria-hidden="true">
                {worker.name
                  .split(/\s+/)
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="worker-info">
                <strong>{worker.name}</strong>
                <span>{worker.role}</span>
              </div>
              <div className="row-actions">
                <button
                  className="icon-button"
                  type="button"
                  aria-label={`Edit ${worker.name}`}
                  onClick={() => startEditing(worker)}
                >
                  Edit
                </button>
                <button
                  className="icon-button danger-action"
                  type="button"
                  aria-label={`Remove ${worker.name}`}
                  onClick={() => {
                    if (
                      !window.confirm(
                        `Remove ${worker.name}? Their assigned jobs will become unassigned. This cannot be undone.`,
                      )
                    ) {
                      return;
                    }
                    if (editingId === worker.id) resetForm();
                    onRemove(worker.id);
                  }}
                >
                  Remove
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
