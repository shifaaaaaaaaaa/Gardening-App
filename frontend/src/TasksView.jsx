import { useState, useEffect } from 'react';

const API = 'http://localhost:3001';
const DAY = 86400000;

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function TasksView() {
  const [season, setSeason] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCompleted, setShowCompleted] = useState(false);
  const [weekdayTime, setWeekdayTime] = useState(
    () => localStorage.getItem('reminderWeekday') || '17:00'
  );
  const [weekendTime, setWeekendTime] = useState(
    () => localStorage.getItem('reminderWeekend') || '09:00'
  );

  function loadTasks(seasonId) {
    return fetch(`${API}/api/seasons/${seasonId}/tasks`)
      .then((r) => r.json())
      .then(setTasks);
  }

  function load() {
    return fetch(`${API}/api/gardens`)
      .then((r) => r.json())
      .then((gardens) => {
        let found = null;
        for (const g of gardens) {
          const s = g.seasons.find((se) => se.lastSpringFrost);
          if (s) {
            found = s;
            break;
          }
        }
        if (!found) {
          setError('Add a season with frost dates first (in My Gardens).');
          return;
        }
        setSeason(found);
        return loadTasks(found.id);
      });
  }

  useEffect(() => {
    load().then(() => setLoading(false));
  }, []);

  function generate() {
    if (!season) return;
    if (
      tasks.length > 0 &&
      !window.confirm('This rebuilds every task and clears any "done" ticks. Continue?')
    ) {
      return;
    }
    fetch(`${API}/api/seasons/${season.id}/generate-tasks`, { method: 'POST' })
      .then((r) => r.json())
      .then(() => loadTasks(season.id));
  }

  function toggleDone(task) {
    fetch(`${API}/api/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done: !task.done }),
    }).then(() => season && loadTasks(season.id));
  }

  if (loading) return <p>Loading tasks…</p>;
  if (error) return <p>{error}</p>;

  // Done tasks live in their own "Completed" section; the dated
  // groups only show what is still outstanding.
  const active = tasks.filter((t) => !t.done);
  const completed = tasks.filter((t) => t.done);

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekEnd = new Date(startOfToday.getTime() + 7 * DAY);

  const overdue = active.filter((t) => new Date(t.dueDate) < startOfToday);
  const thisWeek = active.filter((t) => {
    const d = new Date(t.dueDate);
    return d >= startOfToday && d < weekEnd;
  });
  const later = active.filter((t) => new Date(t.dueDate) >= weekEnd);

  // One task row — shared by every section.
  function taskItem(t) {
    return (
      <li key={t.id} style={{ padding: '3px 0' }}>
        <label
          style={{
            textDecoration: t.done ? 'line-through' : 'none',
            color: t.done ? '#999' : 'inherit',
          }}
        >
          <input type="checkbox" checked={t.done} onChange={() => toggleDone(t)} />{' '}
          {t.label}{' '}
          <span style={{ color: '#888', fontSize: '12px' }}>· {formatDate(t.dueDate)}</span>
        </label>
      </li>
    );
  }

  function renderSection(title, items, emptyText) {
    return (
      <div style={{ marginBottom: '18px' }}>
        <h3 style={{ marginBottom: '4px' }}>
          {title} ({items.length})
        </h3>
        {items.length === 0 ? (
          <p style={{ color: '#888', margin: 0 }}>{emptyText}</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {items.map(taskItem)}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div>
      <h2>Tasks — {season.year}</h2>
      <button onClick={generate}>Generate tasks from the calendar</button>
      <p style={{ fontSize: '12px', color: '#888', margin: '4px 0 0' }}>
        Changed your plan (added a plant, switched to a bought seedling)? Regenerate
        to refresh this list.
      </p>
      {tasks.length > 0 && (
        <div style={{ marginTop: '10px', fontSize: '13px' }}>
          <strong>Calendar export.</strong> Choose when you'd like to be reminded,
          then download:
          <div style={{ marginTop: '4px' }}>
            <label>
              Weekday reminder:{' '}
              <input
                type="time"
                value={weekdayTime}
                onChange={(e) => {
                  setWeekdayTime(e.target.value);
                  localStorage.setItem('reminderWeekday', e.target.value);
                }}
              />
            </label>{' '}
            <label>
              Weekend reminder:{' '}
              <input
                type="time"
                value={weekendTime}
                onChange={(e) => {
                  setWeekendTime(e.target.value);
                  localStorage.setItem('reminderWeekend', e.target.value);
                }}
              />
            </label>{' '}
            <a
              href={`${API}/api/seasons/${season.id}/tasks.ics?weekday=${encodeURIComponent(
                weekdayTime
              )}&weekend=${encodeURIComponent(weekendTime)}`}
            >
              Download calendar (.ics)
            </a>
          </div>
        </div>
      )}

      {tasks.length === 0 ? (
        <p style={{ marginTop: '12px' }}>
          No tasks yet. Add plants to this season on the Calendar tab, then click
          "Generate tasks from the calendar".
        </p>
      ) : (
        <div style={{ marginTop: '16px' }}>
          {renderSection('⚠ Overdue', overdue, 'Nothing overdue — nicely done.')}
          {renderSection('This week', thisWeek, 'Nothing due in the next 7 days.')}
          {renderSection('Later', later, 'Nothing scheduled later.')}

          {/* Completed tasks — their own collapsible record */}
          <div style={{ marginBottom: '18px' }}>
            <h3
              style={{ marginBottom: '4px', cursor: 'pointer' }}
              onClick={() => setShowCompleted((s) => !s)}
              title="Show or hide finished tasks"
            >
              {showCompleted ? '▾' : '▸'} Completed ({completed.length})
            </h3>
            {showCompleted &&
              (completed.length === 0 ? (
                <p style={{ color: '#888', margin: 0 }}>Nothing completed yet.</p>
              ) : (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {completed.map(taskItem)}
                </ul>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default TasksView;
