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

const SEVERITY_COLORS = {
  'hard-frost': 'var(--danger)',
  frost: 'var(--terracotta)',
  'frost-risk': 'var(--gold)',
};

function formatDayLabel(iso) {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function TasksView() {
  const [season, setSeason] = useState(null);
  // Track the garden so we can pull its weather-derived frost alerts.
  const [garden, setGarden] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCompleted, setShowCompleted] = useState(false);
  // Weather summary for the active garden — full payload so we can show
  // both frost alerts and a watering recommendation from one fetch.
  // null = not yet fetched; { alerts: [], watering: null } = no location.
  const [weatherSummary, setWeatherSummary] = useState(null);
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
        let foundSeason = null;
        let foundGarden = null;
        for (const g of gardens) {
          const s = g.seasons.find((se) => se.lastSpringFrost);
          if (s) {
            foundSeason = s;
            foundGarden = g;
            break;
          }
        }
        if (!foundSeason) {
          setError('Add a season with frost dates first (in My Gardens).');
          return;
        }
        setSeason(foundSeason);
        setGarden(foundGarden);
        // Kick off the weather fetch in the background. The backend caches
        // for an hour, so other views asking for the same garden's weather
        // share the response. If the garden has no location yet, the
        // endpoint 400s — that's a silent no-op here.
        if (foundGarden && foundGarden.latitude != null) {
          fetch(`${API}/api/gardens/${foundGarden.id}/weather`)
            .then((r) => (r.ok ? r.json() : Promise.reject(r)))
            .then((data) =>
              setWeatherSummary({ alerts: data.alerts || [], watering: data.watering || null })
            )
            .catch(() => setWeatherSummary({ alerts: [], watering: null }));
        } else {
          setWeatherSummary({ alerts: [], watering: null });
        }
        return loadTasks(foundSeason.id);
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
            color: t.done ? 'var(--text-faint)' : 'inherit',
          }}
        >
          <input type="checkbox" checked={t.done} onChange={() => toggleDone(t)} />{' '}
          {t.label}{' '}
          <span style={{ color: 'var(--text-faint)', fontSize: '12px' }}>· {formatDate(t.dueDate)}</span>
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
          <p style={{ color: 'var(--text-faint)', margin: 0 }}>{emptyText}</p>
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

      {/* Frost banner — only shows when the garden has a location set */}
      {/* and the upcoming forecast actually has cold nights. */}
      {weatherSummary && weatherSummary.alerts.length > 0 && (
        <div
          style={{
            padding: '10px 14px',
            background: 'color-mix(in oklab, var(--danger) 16%, var(--glass-bg-2))',
            border: `1px solid ${SEVERITY_COLORS[weatherSummary.alerts[0].severity] || 'var(--gold)'}`,
            borderRadius: 8,
            marginBottom: 14,
          }}
        >
          <strong style={{ color: SEVERITY_COLORS[weatherSummary.alerts[0].severity] || 'var(--terracotta)' }}>
            ❄️ Frost in the forecast — {weatherSummary.alerts.length} cold night
            {weatherSummary.alerts.length === 1 ? '' : 's'}:
          </strong>
          <ul style={{ margin: '4px 0 0 18px', fontSize: 13 }}>
            {weatherSummary.alerts.slice(0, 3).map((a) => (
              <li key={a.date}>
                {formatDayLabel(a.date)} — low {a.minC.toFixed(0)}°C ({a.severity.replace('-', ' ')})
              </li>
            ))}
          </ul>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
            Cover tender plants overnight or hold off transplanting. Full forecast on the Weather tab.
          </div>
        </div>
      )}

      {/* Watering recommendation banner — shows when the garden has a */}
      {/* location set. The math is rain forecast vs evapotranspiration. */}
      {weatherSummary && weatherSummary.watering && (
        <div
          style={{
            padding: '10px 14px',
            background: 'color-mix(in oklab, var(--aqua) 12%, var(--glass-bg-2))',
            border: '1px solid var(--glass-brd)',
            borderRadius: 8,
            marginBottom: 14,
          }}
        >
          <strong style={{ color: 'var(--aqua)' }}>💧 Watering this week</strong>
          <div style={{ marginTop: 4, fontSize: 13 }}>
            {weatherSummary.watering.recommendation}
          </div>
        </div>
      )}

      <button onClick={generate}>Generate tasks from the calendar</button>
      <p style={{ fontSize: '12px', color: 'var(--text-faint)', margin: '4px 0 0' }}>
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
                <p style={{ color: 'var(--text-faint)', margin: 0 }}>Nothing completed yet.</p>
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
