import { useState, useEffect } from 'react';
import SeedPacketScanner from './SeedPacketScanner';

// Feature 39 — pollination & seed-starting tracker.
//
// Two practical record-keepers that don't need a server table (kept per-browser
// in localStorage, the same pattern as per-bed sun mapping and the square-foot
// toggle):
//   1. An indoor seed-starting tracker: log a sowing (tray, cells sown, date),
//      then record how many germinated — the app computes the germination rate
//      and an overall average across sowings, so weak seed lots show up.
//   2. A hand-pollination guide + log: cucurbits and indoor fruiting crops set
//      poorly without help; the guide lists which of the crops you grow may need
//      it, with a one-line how-to, and you can log the date you hand-pollinated.

const API = 'http://localhost:3001';

// Crops that commonly benefit from hand pollination. Cucurbits (monoecious —
// separate male/female flowers) when bees are scarce; tomatoes/peppers/eggplant
// indoors or under cover, where wind and insects can't shake the pollen loose.
const HAND_POLLINATE = {
  Cucurbitaceae: 'Separate male and female flowers — pick a male bloom, peel its petals, and dab pollen into the center of each open female flower (the one with a tiny fruit behind it) on a dry morning.',
};
const INDOOR_SHAKE = new Set(['tomato', 'sweet-pepper', 'hot-pepper', 'eggplant']);

function rate(s) {
  if (!s.cellsSown || s.cellsGerminated == null) return null;
  return Math.round((s.cellsGerminated / s.cellsSown) * 100);
}

export default function SeedStartingView() {
  const [plants, setPlants] = useState([]);
  const [sowings, setSowings] = useState([]);
  const [pollenLog, setPollenLog] = useState([]);

  // new-sowing form
  const [plant, setPlant] = useState('');
  const [variety, setVariety] = useState('');
  const [tray, setTray] = useState('');
  const [cells, setCells] = useState('');
  const [date, setDate] = useState('');

  useEffect(() => {
    fetch(`${API}/api/plants`).then((r) => r.json()).then(setPlants).catch(() => {});
    fetch(`${API}/api/seed-sowings`).then((r) => r.json()).then(setSowings).catch(() => {});
    fetch(`${API}/api/pollination-logs`).then((r) => r.json()).then(setPollenLog).catch(() => {});
  }, []);

  function addSowing(e) {
    e.preventDefault();
    if (!plant || !cells) return;
    fetch(`${API}/api/seed-sowings`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plant, variety, tray, cellsSown: Number(cells), dateSown: date || '' }),
    })
      .then((r) => r.json())
      .then((row) => setSowings((cur) => [row, ...cur]));
    setVariety(''); setTray(''); setCells(''); setDate('');
  }

  function recordGerm(id, n) {
    fetch(`${API}/api/seed-sowings/${id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cellsGerminated: Number(n) }),
    })
      .then((r) => r.json())
      .then((row) => setSowings((cur) => cur.map((s) => (s.id === id ? row : s))));
  }
  function removeSowing(id) {
    fetch(`${API}/api/seed-sowings/${id}`, { method: 'DELETE' });
    setSowings((cur) => cur.filter((s) => s.id !== id));
  }

  // Average germination rate across sowings that have a recorded count.
  const rated = sowings.map(rate).filter((r) => r != null);
  const avgRate = rated.length ? Math.round(rated.reduce((a, b) => a + b, 0) / rated.length) : null;

  // Which catalog crops may need hand pollination.
  const needPollination = plants.filter(
    (p) => HAND_POLLINATE[p.family] || INDOOR_SHAKE.has(p.id)
  );

  function logPollination(plantName) {
    const today = new Date().toISOString().slice(0, 10);
    fetch(`${API}/api/pollination-logs`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plant: plantName, date: today }),
    })
      .then((r) => r.json())
      .then((row) => setPollenLog((cur) => [row, ...cur]));
  }

  return (
    <div className="view-surface">
      <h1>Seedlings</h1>
      <p className="ss-lead">Track indoor sowings and germination rates, and keep cucurbits and indoor fruiting crops setting fruit with a little hand pollination.</p>

      {/* ---- Seed-packet OCR scan (feature 33) ---- */}
      <SeedPacketScanner />

      {/* ---- Seed-starting tracker ---- */}
      <section className="glass ss-card">
        <div className="ss-card-head">
          <h2>Seed-starting tracker</h2>
          {avgRate != null && (
            <span className="ss-avg">Avg germination <strong>{avgRate}%</strong> across {rated.length} sowing{rated.length === 1 ? '' : 's'}</span>
          )}
        </div>

        <form className="ss-form" onSubmit={addSowing}>
          <select value={plant} onChange={(e) => setPlant(e.target.value)} required>
            <option value="">Crop…</option>
            {plants.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
          </select>
          <input placeholder="Variety (optional)" value={variety} onChange={(e) => setVariety(e.target.value)} />
          <input placeholder="Tray / label" value={tray} onChange={(e) => setTray(e.target.value)} />
          <input type="number" min="1" placeholder="Cells sown" value={cells} onChange={(e) => setCells(e.target.value)} required />
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <button className="primary" type="submit">Add sowing</button>
        </form>

        {sowings.length === 0 ? (
          <p className="ss-empty">No sowings logged yet. Add one above when you start seeds indoors.</p>
        ) : (
          <ul className="ss-list">
            {sowings.map((s) => {
              const r = rate(s);
              return (
                <li key={s.id} className="ss-row">
                  <div className="ss-row-main">
                    <strong>{s.plant}</strong>{s.variety && ` · ${s.variety}`}
                    {s.tray && <span className="ss-tray">{s.tray}</span>}
                    <span className="ss-sub">
                      {s.cellsSown} cells{s.dateSown && ` · sown ${s.dateSown}`}
                    </span>
                  </div>
                  <div className="ss-germ">
                    {r != null ? (
                      <span className={`ss-rate ${r >= 70 ? 'good' : r >= 40 ? 'ok' : 'low'}`}>
                        {s.cellsGerminated}/{s.cellsSown} · {r}%
                      </span>
                    ) : (
                      <label className="ss-germ-input">
                        germinated:
                        <input type="number" min="0" max={s.cellsSown}
                          onBlur={(e) => e.target.value !== '' && recordGerm(s.id, e.target.value)} />
                      </label>
                    )}
                    <button className="ss-del" onClick={() => removeSowing(s.id)} aria-label="Remove">✕</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* ---- Hand-pollination guide ---- */}
      <section className="glass ss-card">
        <h2>Hand pollination</h2>
        {needPollination.length === 0 ? (
          <p className="ss-empty">Loading the catalog…</p>
        ) : (
          <ul className="ss-poll-list">
            {needPollination.map((p) => {
              const how = HAND_POLLINATE[p.family]
                || 'Indoors or under cover, tap or gently shake the flowering stems at midday to release pollen — or touch each flower with a soft brush.';
              const logged = pollenLog.filter((l) => l.plant === p.name);
              return (
                <li key={p.id} className="ss-poll">
                  <div className="ss-poll-head">
                    <strong>{p.name}</strong>
                    <span className="ss-poll-tag">{HAND_POLLINATE[p.family] ? p.family : 'indoor / under cover'}</span>
                    <button className="ss-poll-log" onClick={() => logPollination(p.name)}>Log today</button>
                  </div>
                  <p className="ss-poll-how">{how}</p>
                  {logged.length > 0 && (
                    <p className="ss-poll-dates">Hand-pollinated: {logged.map((l) => l.date).join(', ')}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
