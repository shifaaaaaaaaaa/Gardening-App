import { useState, useEffect } from 'react';

// See CALENDAR_VIEW.md for the design behind this screen.
const API = 'http://localhost:3001';

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

// Placeholder colours — the real earthy palette arrives in Phase 10.
const SEGMENT_STYLE = {
  indoor:  { background: '#b9a7cf', label: 'Start indoors' },
  ground:  { background: '#9cc090', label: 'In the ground' },
  harvest: { background: '#e0b15c', label: 'Harvest' },
};

const METHOD_LABELS = {
  indoors: 'Start from seed indoors',
  direct: 'Direct sow outdoors',
  seedling: 'Buy a seedling',
};

// The anchor dates a gardener may hand-adjust.
const EDITABLE_KEYS = ['sow-indoors', 'transplant', 'direct-sow'];

// Turn one schedule's events into positioned segments (CALENDAR_VIEW.md §4).
function eventsToSegments(schedule) {
  const ev = {};
  schedule.events.forEach((e) => {
    ev[e.key] = e;
  });
  const segments = [];
  const groundStart = ev['transplant'] || ev['direct-sow'];

  if (ev['sow-indoors'] && ev['transplant']) {
    segments.push({ type: 'indoor', start: ev['sow-indoors'].date, end: ev['transplant'].date });
  }
  if (groundStart && ev['harvest']) {
    segments.push({ type: 'ground', start: groundStart.date, end: ev['harvest'].date });
    segments.push({ type: 'harvest', start: ev['harvest'].date, end: ev['harvest'].endDate });
  }
  return segments;
}

function methodOptions(startMethod) {
  if (startMethod === 'direct') return ['direct'];
  if (startMethod === 'indoors') return ['indoors', 'seedling'];
  return ['indoors', 'direct', 'seedling']; // 'either'
}

function toInputDate(value) {
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Short, readable date for the succession schedule, e.g. "Apr 15".
function fmtShort(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Reduce each succession batch to its sow date and harvest window — feature 35,
// the continuous-harvest planner. Reuses the engine's buildSuccession output.
function successionRows(batches) {
  return batches.map((b, i) => {
    const sow = b.events.find((e) => ['direct-sow', 'sow-indoors', 'transplant'].includes(e.key));
    const harvest = b.events.find((e) => e.key === 'harvest');
    return {
      i,
      sow: sow ? sow.date : null,
      hFrom: harvest ? harvest.date : null,
      hTo: harvest ? harvest.endDate || harvest.date : null,
    };
  });
}

function CalendarView() {
  const [season, setSeason] = useState(null);
  const [rows, setRows] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [addPlantId, setAddPlantId] = useState('');
  const [applyTemplateId, setApplyTemplateId] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  function loadSchedules(foundSeason) {
    const plantings = foundSeason.plantings || [];
    return Promise.all(
      plantings.map((pl) =>
        fetch(`${API}/api/plantings/${pl.id}/schedule`)
          .then((r) => r.json())
          .then((batchList) => ({
            plantingId: pl.id,
            plantId: pl.plantId,
            plantName: pl.plant ? pl.plant.name : pl.plantId,
            method: pl.method || '',
            overrides: pl.overrides ? JSON.parse(pl.overrides) : {},
            varietyId: pl.varietyId || '',
            varieties: pl.plant && pl.plant.varieties ? pl.plant.varieties : [],
            batches: Array.isArray(batchList) ? batchList : [],
          }))
      )
    ).then(setRows);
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
        return loadSchedules(found);
      });
  }

  useEffect(() => {
    Promise.all([
      load(),
      fetch(`${API}/api/plants`).then((r) => r.json()).then(setCatalog),
      fetch(`${API}/api/templates`).then((r) => r.json()).then(setTemplates),
    ]).then(() => setLoading(false));
  }, []);

  function addPlanting() {
    if (!addPlantId || !season) return;
    fetch(`${API}/api/seasons/${season.id}/plantings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plantId: addPlantId }),
    }).then(() => {
      setAddPlantId('');
      load();
    });
  }

  function applyTemplate() {
    if (!applyTemplateId || !season) return;
    fetch(`${API}/api/seasons/${season.id}/apply-template`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ templateId: applyTemplateId }),
    }).then(() => {
      setApplyTemplateId('');
      load();
    });
  }

  function removePlanting(plantingId) {
    fetch(`${API}/api/plantings/${plantingId}`, { method: 'DELETE' }).then(load);
  }

  function updatePlanting(plantingId, changes) {
    fetch(`${API}/api/plantings/${plantingId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    }).then(load);
  }

  function setOverride(row, key, value) {
    const next = { ...row.overrides };
    if (value) next[key] = value;
    else delete next[key];
    updatePlanting(row.plantingId, { overrides: next });
  }

  if (loading) return <p>Loading the calendar…</p>;
  if (error) return <p>{error}</p>;

  const LABEL_WIDTH = 150;

  const controls = (
    <div style={{ marginTop: '16px' }}>
      <div>
        <select value={addPlantId} onChange={(e) => setAddPlantId(e.target.value)}>
          <option value="">— choose a plant —</option>
          {catalog.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>{' '}
        <button onClick={addPlanting}>Add to this season</button>
      </div>
      <div style={{ marginTop: '8px' }}>
        <select value={applyTemplateId} onChange={(e) => setApplyTemplateId(e.target.value)}>
          <option value="">— a themed template —</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>{' '}
        <button onClick={applyTemplate}>Apply template</button>
        {applyTemplateId && (
          <p style={{ fontSize: '12px', color: 'var(--text-faint)', margin: '4px 0 0' }}>
            {templates.find((t) => t.id === applyTemplateId)?.description}
          </p>
        )}
      </div>
    </div>
  );

  if (rows.length === 0) {
    return (
      <div>
        <h2>Planting calendar — {season.year}</h2>
        <p>No plants in this season yet. Add one, or apply a themed template.</p>
        {controls}
      </div>
    );
  }

  // ----- Visible date range from every segment -----
  const allSegments = rows.flatMap((row) => row.batches.flatMap(eventsToSegments));
  const allTimes = allSegments.flatMap((s) => [
    new Date(s.start).getTime(),
    new Date(s.end).getTime(),
  ]);
  const minDate = new Date(Math.min(...allTimes));
  const maxDate = new Date(Math.max(...allTimes));
  const rangeStart = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
  const rangeEnd = new Date(maxDate.getFullYear(), maxDate.getMonth() + 1, 0);
  const span = rangeEnd.getTime() - rangeStart.getTime();

  function dateToPercent(date) {
    return ((new Date(date).getTime() - rangeStart.getTime()) / span) * 100;
  }

  const months = [];
  let m = new Date(rangeStart);
  while (m <= rangeEnd) {
    months.push(new Date(m));
    m = new Date(m.getFullYear(), m.getMonth() + 1, 1);
  }

  return (
    <div>
      <h2>Planting calendar — {season.year}</h2>

      {/* Month strip */}
      <div
        style={{
          position: 'relative',
          height: '20px',
          marginLeft: LABEL_WIDTH,
          borderBottom: '1px solid var(--glass-brd)',
        }}
      >
        {months.map((month) => (
          <div
            key={month.getTime()}
            style={{
              position: 'absolute',
              left: `${dateToPercent(month)}%`,
              fontSize: '12px',
              color: 'var(--text-muted)',
            }}
          >
            {MONTH_NAMES[month.getMonth()]}
          </div>
        ))}
      </div>

      {/* One row per planting, with an expandable adjust panel */}
      {rows.map((row) => {
        const cat = catalog.find((c) => c.id === row.plantId);
        const options = cat ? methodOptions(cat.startMethod) : ['indoors', 'direct', 'seedling'];
        const isOpen = expandedId === row.plantingId;
        const anchorEvents = row.batches[0]
          ? row.batches[0].events.filter((e) => EDITABLE_KEYS.includes(e.key))
          : [];

        return (
          <div key={row.plantingId}>
            <div style={{ display: 'flex', alignItems: 'center', margin: '6px 0' }}>
              <div style={{ width: LABEL_WIDTH, fontSize: '14px' }}>
                <button
                  onClick={() => removePlanting(row.plantingId)}
                  title="Remove from this season"
                  style={{ marginRight: '6px' }}
                >
                  ✕
                </button>
                <span
                  onClick={() => setExpandedId(isOpen ? null : row.plantingId)}
                  style={{ cursor: 'pointer' }}
                  title="Adjust this planting"
                >
                  {row.plantName}
                  {row.batches.length > 1 && (
                    <span style={{ color: 'var(--text-faint)', fontSize: '11px' }}>
                      {' '}×{row.batches.length}
                    </span>
                  )}
                  {cat?.succession && <span title="Succession crop — sow in batches for a continuous harvest"> 🔁</span>}{' '}
                  {isOpen ? '▾' : '▸'}
                </span>
              </div>
              <div
                style={{
                  position: 'relative',
                  flex: 1,
                  height: '22px',
                  background: 'var(--glass-bg-2)',
                  borderRadius: '4px',
                }}
              >
                {row.batches.flatMap((batch, bi) =>
                  eventsToSegments(batch).map((seg, i) => (
                    <div
                      key={`${bi}-${i}`}
                      title={SEGMENT_STYLE[seg.type].label}
                      style={{
                        position: 'absolute',
                        left: `${dateToPercent(seg.start)}%`,
                        width: `${dateToPercent(seg.end) - dateToPercent(seg.start)}%`,
                        height: '100%',
                        background: SEGMENT_STYLE[seg.type].background,
                        borderRadius: '4px',
                      }}
                    />
                  ))
                )}
              </div>
            </div>

            {/* The adjust panel */}
            {isOpen && (
              <div
                style={{
                  marginLeft: LABEL_WIDTH,
                  marginBottom: '10px',
                  padding: '10px',
                  background: 'var(--glass-bg-2)',
                  borderRadius: '6px',
                  fontSize: '13px',
                }}
              >
                <div style={{ marginBottom: '8px' }}>
                  <label>
                    How it's grown:{' '}
                    <select
                      value={row.method}
                      onChange={(e) => updatePlanting(row.plantingId, { method: e.target.value })}
                    >
                      <option value="">Engine default</option>
                      {options.map((opt) => (
                        <option key={opt} value={opt}>
                          {METHOD_LABELS[opt]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {row.varieties.length > 0 && (
                  <div style={{ marginBottom: '8px' }}>
                    <label>
                      Variety:{' '}
                      <select
                        value={row.varietyId}
                        onChange={(e) =>
                          updatePlanting(row.plantingId, { varietyId: e.target.value })
                        }
                      >
                        <option value="">Generic (catalog range)</option>
                        {row.varieties.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name}
                            {v.daysToMaturity ? ` — ${v.daysToMaturity} days` : ''}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}

                <div>
                  <strong>Adjust dates:</strong>
                  {anchorEvents.length === 0 && <span> none for this method.</span>}
                  {anchorEvents.map((e) => (
                    <div key={e.key} style={{ marginTop: '4px' }}>
                      {e.label}:{' '}
                      <input
                        type="date"
                        value={toInputDate(e.date)}
                        onChange={(ev) => setOverride(row, e.key, ev.target.value)}
                      />
                      {e.overridden && <span style={{ color: 'var(--gold)' }}> (adjusted)</span>}
                    </div>
                  ))}
                </div>
                {Object.keys(row.overrides).length > 0 && (
                  <button
                    style={{ marginTop: '8px' }}
                    onClick={() => updatePlanting(row.plantingId, { overrides: {} })}
                  >
                    Clear adjustments
                  </button>
                )}

                {/* Feature 35 — continuous-harvest succession schedule */}
                {row.batches.length > 1 ? (
                  (() => {
                    const sr = successionRows(row.batches);
                    const interval = cat?.successionIntervalDays;
                    return (
                      <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--glass-brd)' }}>
                        <strong>🔁 Continuous harvest</strong>
                        <p style={{ margin: '4px 0 6px', color: 'var(--text-muted)', fontSize: '12px' }}>
                          Re-sow {interval ? `every ~${interval} days` : 'at intervals'} for a steady supply —{' '}
                          {sr.length} sowings, harvesting {fmtShort(sr[0].hFrom)} – {fmtShort(sr[sr.length - 1].hTo)}.
                        </p>
                        <ol style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: 'var(--text)' }}>
                          {sr.map((r) => (
                            <li key={r.i} style={{ marginBottom: '2px' }}>
                              Sow {fmtShort(r.sow)} → harvest {fmtShort(r.hFrom)} – {fmtShort(r.hTo)}
                            </li>
                          ))}
                        </ol>
                      </div>
                    );
                  })()
                ) : cat?.succession ? (
                  <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--glass-brd)' }}>
                    <strong>🔁 Continuous harvest</strong>
                    <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: '12px' }}>
                      {row.plantName} can be succession-sown. Set “How it's grown” to{' '}
                      <em>Direct sow outdoors</em> above to plan re-sowings across the season.
                    </p>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        );
      })}

      {/* Legend */}
      <div style={{ marginTop: '14px', fontSize: '12px', display: 'flex', gap: '16px' }}>
        {Object.values(SEGMENT_STYLE).map((s) => (
          <span key={s.label}>
            <span
              style={{
                display: 'inline-block',
                width: '12px',
                height: '12px',
                background: s.background,
                borderRadius: '3px',
                marginRight: '5px',
                verticalAlign: 'middle',
              }}
            />
            {s.label}
          </span>
        ))}
      </div>

      {controls}
    </div>
  );
}

export default CalendarView;
