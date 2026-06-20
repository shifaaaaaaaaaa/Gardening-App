import { useState, useEffect } from 'react';
import { useUnits } from './UnitsContext';
import { formatTemp } from './units';

// The "Today" home dashboard (feature 40): one glance at what matters now —
// the weather and any frost/watering alerts, this week's tasks, and recent
// journal activity for the active garden. Read-only; it stitches together
// data the app already serves.

const API = 'http://localhost:3001';

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
function fmtDate(value) {
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function TodayView({ onNavigate }) {
  const { system } = useUnits();
  const [gardens, setGardens] = useState([]);
  const [gardenId, setGardenId] = useState('');
  const [weather, setWeather] = useState(null);
  const [weatherErr, setWeatherErr] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/api/gardens`)
      .then((r) => r.json())
      .then((gs) => {
        setGardens(gs);
        // Prefer a garden that already has a location set.
        const withLoc = gs.find((g) => g.latitude != null);
        setGardenId((withLoc || gs[0])?.id || '');
        setLoading(false);
      });
  }, []);

  const garden = gardens.find((g) => g.id === gardenId) || null;
  // The latest season that has frost dates drives the task list.
  const season = garden
    ? [...(garden.seasons || [])].sort((a, b) => b.year - a.year).find((s) => s.lastSpringFrost) ||
      garden.seasons?.[0]
    : null;

  // Weather for the active garden (if it has a location).
  useEffect(() => {
    setWeather(null);
    setWeatherErr(null);
    if (!garden || garden.latitude == null) return;
    fetch(`${API}/api/gardens/${garden.id}/weather`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => (ok ? setWeather(d) : setWeatherErr(d.error || 'Weather unavailable')))
      .catch(() => setWeatherErr('Weather service unavailable'));
  }, [gardenId]);

  // Tasks for the active season.
  useEffect(() => {
    setTasks([]);
    if (!season) return;
    fetch(`${API}/api/seasons/${season.id}/tasks`)
      .then((r) => r.json())
      .then((t) => setTasks(Array.isArray(t) ? t : []));
  }, [season?.id]);

  if (loading) return <p>Loading your garden…</p>;

  if (!gardens.length) {
    return (
      <div className="view-surface">
        <h1>Welcome to Green Thumb 🌱</h1>
        <p>Start by creating a garden — then this dashboard fills with your weather, tasks, and journal.</p>
        <button className="primary" onClick={() => onNavigate('gardens')}>Create your first garden</button>
      </div>
    );
  }

  const today = startOfToday();
  const weekEnd = new Date(today.getTime() + 7 * 86400000);
  const open = tasks.filter((t) => !t.done);
  const overdue = open.filter((t) => new Date(t.dueDate) < today);
  const thisWeek = open.filter((t) => {
    const d = new Date(t.dueDate);
    return d >= today && d <= weekEnd;
  });
  const todayDow = new Date();

  const recentJournal = (garden?.journal || []).slice(0, 5);
  const cur = weather?.current;
  const frost = (weather?.alerts || [])[0];

  return (
    <div className="today">
      <div className="today-head">
        <div>
          <p className="today-eyebrow">
            {todayDow.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h1>Good day in the garden</h1>
        </div>
        {gardens.length > 1 && (
          <select value={gardenId} onChange={(e) => setGardenId(e.target.value)} aria-label="Choose garden">
            {gardens.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        )}
      </div>

      <div className="today-grid">
        {/* Weather */}
        <section className="today-card">
          <h3>Weather{garden ? ` · ${garden.locationName || garden.name}` : ''}</h3>
          {garden && garden.latitude == null ? (
            <>
              <p className="muted">No location set for this garden yet.</p>
              <button onClick={() => onNavigate('weather')}>Set a location</button>
            </>
          ) : weatherErr ? (
            <p className="muted">{weatherErr}</p>
          ) : !weather ? (
            <p className="muted">Loading weather…</p>
          ) : (
            <>
              <div className="today-temp">
                <span className="today-icon">{cur?.codeDesc?.icon}</span>
                <span className="today-deg">{cur ? formatTemp(cur.temperature_2m, system) : '—'}</span>
                <span className="muted">{cur?.codeDesc?.label}</span>
              </div>
              {frost && (
                <p className="today-alert frost">
                  ❄ {frost.severity.replace('-', ' ')} {fmtDate(frost.date)} (low {formatTemp(frost.minC, system)}) — protect tender plants.
                </p>
              )}
              {weather.watering && (
                <p className="muted today-water">💧 {weather.watering.recommendation}</p>
              )}
              <button onClick={() => onNavigate('weather')}>7-day forecast →</button>
            </>
          )}
        </section>

        {/* Tasks */}
        <section className="today-card">
          <h3>This week</h3>
          {!season ? (
            <p className="muted">Add a season with frost dates to generate tasks.</p>
          ) : open.length === 0 ? (
            <p className="muted">No open tasks — you're all caught up. 🌿</p>
          ) : (
            <>
              <div className="today-counts">
                {overdue.length > 0 && <span className="pill overdue">{overdue.length} overdue</span>}
                <span className="pill">{thisWeek.length} due this week</span>
              </div>
              <ul className="today-list">
                {[...overdue, ...thisWeek].slice(0, 6).map((t) => (
                  <li key={t.id}>
                    <span className={new Date(t.dueDate) < today ? 'due overdue' : 'due'}>{fmtDate(t.dueDate)}</span>
                    {t.label}
                  </li>
                ))}
              </ul>
              <button onClick={() => onNavigate('tasks')}>All tasks →</button>
            </>
          )}
        </section>

        {/* Recent journal */}
        <section className="today-card">
          <h3>Recent activity</h3>
          {recentJournal.length === 0 ? (
            <p className="muted">No journal entries yet.</p>
          ) : (
            <ul className="today-list">
              {recentJournal.map((j) => (
                <li key={j.id}>
                  <span className="due">{fmtDate(j.date)}</span>
                  <span className="today-jtype">{j.type}</span>
                  {j.plant ? ` · ${j.plant.name}` : ''}
                  {j.amount ? ` · ${j.amount}` : ''}
                </li>
              ))}
            </ul>
          )}
          <button onClick={() => onNavigate('journal')}>Open journal →</button>
        </section>
      </div>
    </div>
  );
}
