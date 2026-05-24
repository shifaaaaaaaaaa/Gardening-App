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

function CalendarView() {
  const [season, setSeason] = useState(null);
  const [rows, setRows] = useState([]); // [{ plantingId, plant, batches }]
  const [catalog, setCatalog] = useState([]);
  const [addPlantId, setAddPlantId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch a schedule for every planting in the season.
  function loadSchedules(foundSeason) {
    const plantings = foundSeason.plantings || [];
    return Promise.all(
      plantings.map((pl) => {
        const methodParam = pl.method ? `&method=${pl.method}` : '';
        return fetch(
          `${API}/api/schedule?plantId=${pl.plantId}&seasonId=${foundSeason.id}${methodParam}`
        )
          .then((r) => r.json())
          .then((batchList) => ({
            plantingId: pl.id,
            plant: pl.plant ? pl.plant.name : pl.plantId,
            batches: Array.isArray(batchList) ? batchList : [],
          }));
      })
    ).then(setRows);
  }

  // Load the season (with its plantings) and all its schedules.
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

  function removePlanting(plantingId) {
    fetch(`${API}/api/plantings/${plantingId}`, { method: 'DELETE' }).then(load);
  }

  if (loading) return <p>Loading the calendar…</p>;
  if (error) return <p>{error}</p>;

  const LABEL_WIDTH = 130;

  // The add-a-plant control sits below the timeline and always shows.
  const addControl = (
    <div style={{ marginTop: '16px' }}>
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
  );

  if (rows.length === 0) {
    return (
      <div>
        <h2>Planting calendar — {season.year}</h2>
        <p>No plants in this season yet. Add one to see its schedule.</p>
        {addControl}
      </div>
    );
  }

  // ----- Work out the visible date range from every segment -----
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

  // The one trick: a date becomes a percentage across the range.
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
          borderBottom: '1px solid #ccc',
        }}
      >
        {months.map((month) => (
          <div
            key={month.getTime()}
            style={{
              position: 'absolute',
              left: `${dateToPercent(month)}%`,
              fontSize: '12px',
              color: '#666',
            }}
          >
            {MONTH_NAMES[month.getMonth()]}
          </div>
        ))}
      </div>

      {/* One row per planting */}
      {rows.map((row) => (
        <div
          key={row.plantingId}
          style={{ display: 'flex', alignItems: 'center', margin: '6px 0' }}
        >
          <div style={{ width: LABEL_WIDTH, fontSize: '14px' }}>
            <button
              onClick={() => removePlanting(row.plantingId)}
              title="Remove from this season"
              style={{ marginRight: '6px' }}
            >
              ✕
            </button>
            {row.plant}
            {row.batches.length > 1 && (
              <span style={{ color: '#888', fontSize: '11px' }}> ×{row.batches.length}</span>
            )}
          </div>
          <div
            style={{
              position: 'relative',
              flex: 1,
              height: '22px',
              background: '#f0efe9',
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
      ))}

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

      {addControl}
    </div>
  );
}

export default CalendarView;
