import { useState, useEffect } from 'react';
import { useUnits } from './UnitsContext';
import { estimatedYieldKgPerPlant, estimatedPricePerKg, formatWeight } from './yieldHelpers';
import API from './api';

// See CALENDAR_VIEW.md for the design behind this screen.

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
  const { system } = useUnits();
  const [season, setSeason] = useState(null);
  const [garden, setGarden] = useState(null);
  const [showForecast, setShowForecast] = useState(false);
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
        let foundGarden = null;
        for (const g of gardens) {
          const s = g.seasons.find((se) => se.lastSpringFrost);
          if (s) {
            found = s;
            foundGarden = g;
            break;
          }
        }
        if (!found) {
          setError('Add a season with frost dates first (in My Gardens).');
          return;
        }
        setSeason(found);
        setGarden(foundGarden);
        return loadSchedules(found);
      });
  }

  useEffect(() => {
    Promise.all([
      load(),
      fetch(`${API}/api/plants`).then((r) => r.json()).then(setCatalog),
      fetch(`${API}/api/templates`).then((r) => r.json()).then(setTemplates),
    ]).then(() => setLoading(false));
    // Initial bootstrap only; later mutations call load explicitly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // ----- Feature 31: harvest yield + value forecast -----
  function placementQty(plantId) {
    let q = 0;
    (garden?.beds || []).forEach((b) =>
      (b.placements || []).forEach((pl) => { if (pl.plantId === plantId) q += pl.quantity; })
    );
    return q;
  }
  const forecast = rows
    .map((row) => {
      const cat = catalog.find((c) => c.id === row.plantId);
      const perPlant = estimatedYieldKgPerPlant(cat);
      if (perPlant == null) return null;
      const qty = Math.max(1, placementQty(row.plantId));
      const kg = perPlant * qty;
      const value = kg * (estimatedPricePerKg(cat) || 0);
      const harv = row.batches[0]?.events.find((e) => e.key === 'harvest');
      const month = harv ? new Date(harv.date).toLocaleDateString('en-US', { month: 'short' }) : '—';
      return { name: row.plantName, qty, kg, value, month };
    })
    .filter(Boolean)
    .sort((a, b) => b.value - a.value);
  const totalKg = forecast.reduce((s, f) => s + f.kg, 0);
  const totalVal = forecast.reduce((s, f) => s + f.value, 0);

  return (
    <div>
      <h2>Planting calendar — {season.year}</h2>

      {forecast.length > 0 && (
        <div className="forecast">
          <button className="forecast-toggle" onClick={() => setShowForecast((v) => !v)}>
            📊 Harvest forecast — ≈ {formatWeight(totalKg, system)} · est. value ${totalVal.toFixed(0)} {showForecast ? '▾' : '▸'}
          </button>
          {showForecast && (
            <div className="forecast-body">
              <table className="forecast-table">
                <thead>
                  <tr><th>Crop</th><th>Plants</th><th>Est. yield</th><th>Harvest</th><th>Value</th></tr>
                </thead>
                <tbody>
                  {forecast.map((f) => (
                    <tr key={f.name}>
                      <td>{f.name}</td>
                      <td>{f.qty}</td>
                      <td>{formatWeight(f.kg, system)}</td>
                      <td>{f.month}</td>
                      <td>${f.value.toFixed(0)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr><td><strong>Total</strong></td><td /><td><strong>{formatWeight(totalKg, system)}</strong></td><td /><td><strong>${totalVal.toFixed(0)}</strong></td></tr>
                </tfoot>
              </table>
              <p className="forecast-note">
                Rough estimates from extension-average yields and typical retail prices; quantities come from your bed placements (1 assumed if a crop isn't placed yet). Flowers and snipping herbs are excluded.
              </p>
            </div>
          )}
        </div>
      )}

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
