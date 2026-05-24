import { useState, useEffect } from 'react';

// See CALENDAR_VIEW.md for the design behind this screen.
const API = 'http://localhost:3001';

// Until session 4.4 lets the gardener pick plantings, the calendar
// shows a small fixed set so we can prove the rendering works.
const DEMO_PLANTS = ['tomato', 'lettuce', 'radish'];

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
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch(`${API}/api/gardens`)
      .then((r) => r.json())
      .then((gardens) => {
        // Find the first season anywhere that has frost dates set.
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
          setLoading(false);
          return;
        }
        setSeason(found);
        return Promise.all(
          DEMO_PLANTS.map((id) =>
            fetch(`${API}/api/schedule?plantId=${id}&seasonId=${found.id}`).then((r) => r.json())
          )
        ).then((results) => {
          // Each result is an ARRAY of batch-schedules for one plant.
          const built = results
            .filter((list) => Array.isArray(list) && list.length > 0 && list[0].events)
            .map((list) => ({ plant: list[0].plant, batches: list }));
          setRows(built);
          setLoading(false);
        });
      });
  }, []);

  if (loading) return <p>Loading the calendar…</p>;
  if (error) return <p>{error}</p>;
  if (rows.length === 0) return <p>No schedules to show yet.</p>;

  // ----- Work out the visible date range from every segment -----
  const allSegments = rows.flatMap((row) => row.batches.flatMap(eventsToSegments));
  const allTimes = allSegments.flatMap((s) => [
    new Date(s.start).getTime(),
    new Date(s.end).getTime(),
  ]);
  const minDate = new Date(Math.min(...allTimes));
  const maxDate = new Date(Math.max(...allTimes));
  // Round out to whole months.
  const rangeStart = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
  const rangeEnd = new Date(maxDate.getFullYear(), maxDate.getMonth() + 1, 0);
  const span = rangeEnd.getTime() - rangeStart.getTime();

  // The one trick: a date becomes a percentage across the range.
  function dateToPercent(date) {
    return ((new Date(date).getTime() - rangeStart.getTime()) / span) * 100;
  }

  // Build the list of months in the range.
  const months = [];
  let m = new Date(rangeStart);
  while (m <= rangeEnd) {
    months.push(new Date(m));
    m = new Date(m.getFullYear(), m.getMonth() + 1, 1);
  }

  const LABEL_WIDTH = 90;

  return (
    <div>
      <h2>Planting calendar — {season.year}</h2>

      {/* Month strip, offset to sit above the tracks */}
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

      {/* One row per plant; a row draws the segments of every batch */}
      {rows.map((row) => (
        <div
          key={row.plant}
          style={{ display: 'flex', alignItems: 'center', margin: '6px 0' }}
        >
          <div style={{ width: LABEL_WIDTH, fontSize: '14px' }}>
            {row.plant}
            {row.batches.length > 1 && (
              <span style={{ color: '#888', fontSize: '11px' }}>
                {' '}×{row.batches.length}
              </span>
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
      <p style={{ fontSize: '12px', color: '#888', marginTop: '10px' }}>
        Succession crops (lettuce, radish) show a band for each re-sown batch.
      </p>
    </div>
  );
}

export default CalendarView;
