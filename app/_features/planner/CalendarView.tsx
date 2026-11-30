import { getWeekDates, formatDateRange, toDateInputValue } from './date-utils';
import type { Shift, Worker } from './planner-types';

interface CalendarViewProps {
  shifts: Shift[];
  workers: Worker[];
  weekDate: Date;
  today: string;
  onWeekChange: (offset: number) => void;
  onAddShift: (date: string) => void;
  onEditShift: (id: string) => void;
}

const weekdayFormatter = new Intl.DateTimeFormat('en', { weekday: 'short' });
const monthDayFormatter = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
});

export default function CalendarView({
  shifts,
  workers,
  weekDate,
  today,
  onWeekChange,
  onAddShift,
  onEditShift,
}: CalendarViewProps) {
  const weekDays = getWeekDates(weekDate);

  return (
    <section className="calendar-panel" aria-labelledby="calendar-heading">
      <div className="calendar-heading">
        <div>
          <p className="eyebrow">CLIENT VISITS</p>
          <h2 id="calendar-heading">Weekly route plan</h2>
          <p className="date-range">
            {formatDateRange(weekDays[0], weekDays[weekDays.length - 1])}
          </p>
        </div>
        <div className="calendar-controls" aria-label="Calendar navigation">
          <button
            className="button button-quiet button-small today-button"
            type="button"
            onClick={() => onWeekChange(0)}
          >
            Today
          </button>
          <button
            className="calendar-arrow"
            type="button"
            aria-label="Previous week"
            onClick={() => onWeekChange(-1)}
          >
            &lt;
          </button>
          <button
            className="calendar-arrow"
            type="button"
            aria-label="Next week"
            onClick={() => onWeekChange(1)}
          >
            &gt;
          </button>
        </div>
      </div>

      <div className="calendar-grid">
        {weekDays.map((day) => {
          const date = toDateInputValue(day);
          const dayShifts = shifts
            .filter((shift) => shift.date === date)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          const isToday = date === today;

          return (
            <div className={`calendar-day${isToday ? ' is-today' : ''}`} key={date}>
              <div className="calendar-day-heading">
                <span>{weekdayFormatter.format(day)}</span>
                <strong>{monthDayFormatter.format(day)}</strong>
              </div>
              <div className="day-shifts">
                {dayShifts.map((shift) => {
                  const worker = workers.find((item) => item.id === shift.workerId);
                  return (
                    <button
                      className={`calendar-shift${shift.workerId ? '' : ' is-unassigned'}`}
                      key={shift.id}
                      type="button"
                      onClick={() => onEditShift(shift.id)}
                      title={`Edit ${shift.serviceType} at ${shift.siteName}`}
                    >
                      <span className="calendar-shift-time">
                        {shift.startTime}-{shift.endTime}
                      </span>
                      <strong>{shift.siteName || 'Client site'}</strong>
                      <span className="calendar-shift-detail">{shift.serviceType}</span>
                      <span className="calendar-shift-worker">
                        {worker?.name ?? 'Cleaner needed'}
                      </span>
                    </button>
                  );
                })}
                {dayShifts.length === 0 && (
                  <span className="no-shifts">No visits</span>
                )}
              </div>
              <button
                className="add-day-shift"
                type="button"
                onClick={() => onAddShift(date)}
                aria-label={`Add cleaning job on ${monthDayFormatter.format(day)}`}
              >
                + Add job
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
