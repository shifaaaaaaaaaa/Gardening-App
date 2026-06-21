import { useState, useEffect } from 'react';
import { DndContext, DragOverlay, useDraggable, useDroppable } from '@dnd-kit/core';
import { useUnits } from './UnitsContext';
import { useToast } from './ToastContext';
import { lengthUnitsFor, defaultBedUnit, unitToCm, cmToUnit } from './units';
import {
  plantsThatFit,
  sfgPerSquare,
  sfgSquares,
  squarePx,
  companionHints,
  rotationReport,
  autoPlanBed,
  sunLevelFromHours,
  SUN_LEVEL_LABEL,
} from './bedHelpers';

const API = 'http://localhost:3001';
const BED_TYPES = ['raised', 'in-ground', 'container'];
const SUN_LEVELS = ['full', 'part', 'shade'];

// Escape text before putting it into the printable HTML page.
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// The plain look of a plant chip — used for the palette chip and for
// the floating copy that follows the cursor while dragging.
function ChipVisual({ name, dragging }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '3px 8px',
        background: 'color-mix(in oklab, var(--green) 14%, var(--glass-bg-2))',
        border: '1px solid var(--glass-brd)',
        borderRadius: '4px',
        fontSize: '13px',
        cursor: 'grab',
        boxShadow: dragging ? '0 3px 8px rgba(0,0,0,0.35)' : 'none',
      }}
    >
      {name}
    </span>
  );
}

function PlantChip({ plant, keyPrefix = 'cat' }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    // The prefix keeps ids unique when the same plant is draggable
    // from two palettes (the catalog and the season plan).
    id: `${keyPrefix}-plant-${plant.id}`,
    data: { plantId: plant.id, name: plant.name },
  });
  return (
    <span
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={{
        display: 'inline-block',
        margin: '3px',
        opacity: isDragging ? 0.3 : 1,
        touchAction: 'none',
      }}
    >
      <ChipVisual name={plant.name} />
    </span>
  );
}

// A bed plants can be dropped onto. In square-foot mode it shows a
// 1-foot grid drawn with CSS background gradients.
function BedBox({ bed, pxPerCm, sfg, children }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `bed-${bed.id}`,
    data: { bedId: bed.id },
  });
  const sq = squarePx(pxPerCm);
  const gridStyle = sfg
    ? {
        backgroundImage:
          `repeating-linear-gradient(to right, transparent 0, transparent ${sq - 1}px, var(--green) ${sq - 1}px, var(--green) ${sq}px),` +
          `repeating-linear-gradient(to bottom, transparent 0, transparent ${sq - 1}px, var(--green) ${sq - 1}px, var(--green) ${sq}px)`,
      }
    : {};
  return (
    <div
      ref={setNodeRef}
      style={{
        width: `${Math.max(90, bed.lengthCm * pxPerCm)}px`,
        height: `${Math.max(60, bed.widthCm * pxPerCm)}px`,
        background: isOver
          ? 'color-mix(in oklab, var(--green) 28%, var(--glass-bg-2))'
          : 'color-mix(in oklab, var(--green) 14%, var(--glass-bg-2))',
        ...gridStyle,
        border: '2px solid var(--green)',
        borderRadius: '4px',
        padding: '4px',
        display: 'flex',
        flexWrap: 'wrap',
        alignContent: 'flex-start',
        gap: '3px',
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      {children}
    </div>
  );
}

function BedDesigner() {
  const { system } = useUnits();
  const { undoToast } = useToast();
  const [gardens, setGardens] = useState([]);
  const [selectedGardenId, setSelectedGardenId] = useState('');
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [bedUnit, setBedUnit] = useState(defaultBedUnit(system));
  const [activeName, setActiveName] = useState(null);

  // Per-bed observed sun-hours (feature 37), now persisted on the bed record
  // (lifted out of localStorage). Maps bedId -> hours/day (string), seeded from
  // the loaded beds.
  const [sunHours, setSunHours] = useState({});
  function setBedSunHours(bedId, val) {
    setSunHours((cur) => {
      const next = { ...cur };
      if (val === '' || val == null) delete next[bedId];
      else next[bedId] = val;
      return next;
    });
    fetch(`${API}/api/beds/${bedId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sunHours: val === '' ? null : Number(val) }),
    });
  }
  // A bed with its sun level refined by any logged sun-hours, for the planner.
  function effectiveBed(bed) {
    const lvl = sunLevelFromHours(sunHours[bed.id]);
    return lvl ? { ...bed, sun: lvl } : bed;
  }

  // Smart auto-planner state (Phase 11).
  const [planBedId, setPlanBedId] = useState(null);
  const [plan, setPlan] = useState(null);
  const [planGoal, setPlanGoal] = useState('all');
  const [planVariant, setPlanVariant] = useState(0);
  const [applying, setApplying] = useState(false);

  // Crop-rotation history panel state.
  const [openHistoryId, setOpenHistoryId] = useState(null);
  const [histYear, setHistYear] = useState(new Date().getFullYear() - 1);
  const [histPlantId, setHistPlantId] = useState('');

  // Which beds are showing the square-foot grid (now persisted on the bed).
  const [sfgBeds, setSfgBeds] = useState(new Set());

  // Fields for the "add a bed" form.
  const [name, setName] = useState('');
  const [bedType, setBedType] = useState('raised');
  const [sun, setSun] = useState('full');
  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');

  function load() {
    return fetch(`${API}/api/gardens`)
      .then((r) => r.json())
      .then((gs) => {
        setGardens(gs);
        setSelectedGardenId((prev) => prev || (gs[0] ? gs[0].id : ''));
      });
  }

  useEffect(() => {
    Promise.all([
      load(),
      fetch(`${API}/api/plants`).then((r) => r.json()).then(setCatalog),
    ]).then(() => setLoading(false));
  }, []);

  useEffect(() => {
    setBedUnit(defaultBedUnit(system));
  }, [system]);

  // Seed the sun-hours map and square-foot set from the beds' persisted fields
  // whenever gardens (re)load — these now live on the bed record, not the browser.
  useEffect(() => {
    const allBeds = gardens.flatMap((g) => g.beds || []);
    const sh = {};
    const sfg = new Set();
    for (const b of allBeds) {
      if (b.sunHours != null) sh[b.id] = String(b.sunHours);
      if (b.squareFoot) sfg.add(b.id);
    }
    setSunHours(sh);
    setSfgBeds(sfg);
  }, [gardens]);

  function toggleSfg(bedId) {
    const nowOn = !sfgBeds.has(bedId);
    setSfgBeds((cur) => {
      const next = new Set(cur);
      if (nowOn) next.add(bedId); else next.delete(bedId);
      return next;
    });
    fetch(`${API}/api/beds/${bedId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ squareFoot: nowOn }),
    });
  }

  function addBed(e) {
    e.preventDefault();
    const garden = gardens.find((g) => g.id === selectedGardenId);
    if (!name.trim() || !length || !width || !garden) return;
    fetch(`${API}/api/gardens/${garden.id}/beds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        bedType,
        sun,
        lengthCm: unitToCm(length, bedUnit),
        widthCm: unitToCm(width, bedUnit),
      }),
    }).then(() => {
      setName('');
      setLength('');
      setWidth('');
      load();
    });
  }

  function removeBed(id) {
    // Deferred delete with an Undo window. Beds live nested inside `gardens`
    // state, so we filter the bed out optimistically; the real DELETE (which
    // also removes its placements/history and unsyncs plantings) only fires
    // when the toast times out. Undo reloads — the bed is still on the server.
    let bedName = 'bed';
    for (const g of gardens) {
      const b = (g.beds || []).find((x) => x.id === id);
      if (b) { bedName = b.name; break; }
    }
    setGardens((gs) =>
      gs.map((g) => ({ ...g, beds: (g.beds || []).filter((b) => b.id !== id) }))
    );
    undoToast(`Removed "${bedName}".`, {
      onCommit: () => fetch(`${API}/api/beds/${id}`, { method: 'DELETE' }),
      onUndo: () => load(),
    });
  }

  // ----- Smart auto-planner (Phase 11) -----
  function openPlan(bed, goal = planGoal, variant = 0) {
    setPlanBedId(bed.id);
    setPlanGoal(goal);
    setPlanVariant(variant);
    setPlan(autoPlanBed(effectiveBed(bed), catalog, { goal, variant }));
  }
  function changeGoal(bed, goal) {
    openPlan(bed, goal, 0);
  }
  function shufflePlan(bed) {
    const v = planVariant + 1;
    setPlanVariant(v);
    setPlan(autoPlanBed(effectiveBed(bed), catalog, { goal: planGoal, variant: v }));
  }
  // Apply the plan: create a placement (with its quantity) for each item.
  async function applyPlan(bed) {
    if (!plan || !plan.items.length) return;
    setApplying(true);
    for (const it of plan.items) {
      await fetch(`${API}/api/beds/${bed.id}/placements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plantId: it.plantId, quantity: it.quantity }),
      });
    }
    setApplying(false);
    setPlanBedId(null);
    setPlan(null);
    load();
  }

  function updateBed(id, changes) {
    fetch(`${API}/api/beds/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    }).then(load);
  }

  function removePlacement(id) {
    fetch(`${API}/api/placements/${id}`, { method: 'DELETE' }).then(load);
  }

  function addHistory(bedId) {
    if (!histPlantId || !histYear) return;
    fetch(`${API}/api/beds/${bedId}/history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year: histYear, plantId: histPlantId }),
    }).then(() => {
      setHistPlantId('');
      load();
    });
  }

  function removeHistory(id) {
    fetch(`${API}/api/bed-history/${id}`, { method: 'DELETE' }).then(load);
  }

  // Session 6.7: open a print-friendly garden plan in a new window.
  // The gardener saves it as a PDF from the browser's print dialog.
  function printPlan() {
    const g = gardens.find((gg) => gg.id === selectedGardenId);
    if (!g) return;
    const win = window.open('', '_blank');
    if (!win) return;

    const bedsHtml = g.beds
      .map((bed) => {
        const plants =
          bed.placements.length === 0
            ? 'no plants placed yet'
            : bed.placements
                .map((pl) => `${escapeHtml(pl.plant.name)} ×${pl.quantity}`)
                .join(', ');
        return `<div class="bed">
          <h3>${escapeHtml(bed.name)}</h3>
          <p>${cmToUnit(bed.lengthCm, bedUnit)} × ${cmToUnit(bed.widthCm, bedUnit)} ${bedUnit}
             · ${escapeHtml(bed.bedType)}, ${escapeHtml(bed.sun)} sun</p>
          <p><strong>Plants:</strong> ${plants}</p>
        </div>`;
      })
      .join('');

    // A combined plant list across every bed.
    const counts = {};
    g.beds.forEach((bed) => {
      bed.placements.forEach((pl) => {
        counts[pl.plant.name] = (counts[pl.plant.name] || 0) + pl.quantity;
      });
    });
    const listHtml =
      Object.keys(counts).length === 0
        ? '<li>No plants placed yet.</li>'
        : Object.keys(counts)
            .sort()
            .map((n) => `<li>${escapeHtml(n)} — ${counts[n]}</li>`)
            .join('');

    win.document.write(`<!doctype html><html><head>
      <title>${escapeHtml(g.name)} — Garden Plan</title>
      <style>
        body { font-family: -apple-system, sans-serif; padding: 28px; color: #2e2a22; }
        h1 { color: #244f30; margin-bottom: 2px; }
        .meta { color: #888; font-size: 13px; margin-bottom: 18px; }
        .bed { border: 1px solid #ccc; border-radius: 6px; padding: 10px 14px; margin: 10px 0; }
        .bed h3 { margin: 0 0 4px; }
        .bed p { margin: 2px 0; font-size: 14px; }
      </style></head><body>
      <h1>${escapeHtml(g.name)} — Garden Plan</h1>
      <div class="meta">Printed ${new Date().toLocaleDateString()}</div>
      <h2>Beds</h2>
      ${bedsHtml || '<p>No beds yet.</p>'}
      <h2>Plant list</h2>
      <ul>${listHtml}</ul>
    </body></html>`);
    win.document.close();
    win.focus();
    win.print();
  }

  // Copy a bed's current plants into its history under this year.
  function archiveBed(bedId) {
    const year = new Date().getFullYear();
    if (!window.confirm(`Save this bed's current plants to its history as ${year}?`)) {
      return;
    }
    fetch(`${API}/api/beds/${bedId}/archive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year }),
    }).then(load);
  }

  function handleDragStart(event) {
    setActiveName(event.active.data.current?.name || null);
  }

  function handleDragCancel() {
    setActiveName(null);
  }

  function handleDragEnd(event) {
    setActiveName(null);
    const { active, over } = event;
    if (!over) return;
    const plantId = active.data.current?.plantId;
    const bedId = over.data.current?.bedId;
    if (!plantId || !bedId) return;
    fetch(`${API}/api/beds/${bedId}/placements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plantId }),
    }).then(load);
  }

  if (loading) return <p>Loading the designer…</p>;
  if (gardens.length === 0) {
    return <p>Create a garden first (in the My Gardens tab).</p>;
  }

  const garden = gardens.find((g) => g.id === selectedGardenId);
  const beds = garden ? garden.beds : [];
  const currentYear = new Date().getFullYear();

  const maxCm = Math.max(1, ...beds.flatMap((b) => [b.lengthCm, b.widthCm]));
  const pxPerCm = Math.min(0.6, 480 / maxCm);

  const filtered = catalog.filter((p) =>
    p.name.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <DndContext
      autoScroll={false}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <h2>Garden designer</h2>

      <div>
        <label>
          Garden:{' '}
          <select
            value={selectedGardenId}
            onChange={(e) => setSelectedGardenId(e.target.value)}
          >
            {gardens.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>{' '}
        <label>
          Enter sizes in:{' '}
          <select value={bedUnit} onChange={(e) => setBedUnit(e.target.value)}>
            {lengthUnitsFor(system).map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>{' '}
        <button onClick={printPlan} title="Open a print-friendly garden plan">
          Print garden plan
        </button>
      </div>

      {garden && garden.seasons[0] && garden.seasons[0].plantings.length > 0 && (
        <div>
          <h3>From your season plan</h3>
          <p style={{ fontSize: '12px', color: 'var(--text-faint)', margin: '2px 0' }}>
            Plants added on the Calendar — drag them onto a bed. A ✓ means it is
            already placed somewhere.
          </p>
          <div>
            {garden.seasons[0].plantings.map((pl) => {
              const placed = garden.beds.some((b) =>
                b.placements.some((p) => p.plantId === pl.plantId)
              );
              return (
                <span key={pl.id} style={{ display: 'inline-block', margin: '0 2px' }}>
                  <PlantChip plant={pl.plant} keyPrefix="plan" />
                  {placed && (
                    <span style={{ color: 'var(--green-bright)', fontSize: '12px' }}> ✓</span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <h3>Plant palette</h3>
      <p style={{ fontSize: '12px', color: 'var(--text-faint)', margin: '2px 0' }}>
        Drag a plant onto a bed below to place it. Placing it also adds it to your
        season plan, so it gets scheduled.
      </p>
      <input
        placeholder="filter plants…"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />
      <div
        style={{
          maxHeight: '150px',
          overflowY: 'auto',
          border: '1px solid var(--glass-brd)',
          borderRadius: '4px',
          padding: '4px',
          marginTop: '4px',
        }}
      >
        {filtered.map((p) => (
          <PlantChip key={p.id} plant={p} />
        ))}
      </div>

      <h3>Beds</h3>
      {beds.length === 0 ? (
        <p>No beds in this garden yet — add one below.</p>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px' }}>
          {beds.map((bed) => {
            const sfgOn = sfgBeds.has(bed.id);
            const placedPlants = bed.placements
              .map((pl) => catalog.find((c) => c.id === pl.plantId))
              .filter(Boolean);
            const hints = companionHints(placedPlants);
            const squares = sfgSquares(bed);
            const rotation = rotationReport(placedPlants, bed.history, currentYear);
            const historyOpen = openHistoryId === bed.id;

            return (
              <div key={bed.id} style={{ maxWidth: '320px' }}>
                <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '3px' }}>
                  {bed.name}{' '}
                  <label style={{ fontSize: '11px', fontWeight: 'normal', color: 'var(--text-muted)' }}>
                    <input
                      type="checkbox"
                      checked={sfgOn}
                      onChange={() => toggleSfg(bed.id)}
                    />{' '}
                    square-foot grid
                  </label>
                </div>

                <BedBox bed={bed} pxPerCm={pxPerCm} sfg={sfgOn}>
                  {bed.placements.map((pl) => {
                    const plant = catalog.find((c) => c.id === pl.plantId);
                    const fit = plant ? plantsThatFit(plant, bed) : null;
                    const over = fit != null && pl.quantity > fit;
                    const info = sfgOn
                      ? plant
                        ? ` · ${sfgPerSquare(plant)}/sq`
                        : ''
                      : fit != null
                        ? ` · fits ~${fit}`
                        : '';
                    return (
                      <span
                        key={pl.id}
                        style={{
                          background: 'var(--glass-bg-2)',
                          border: `1px solid ${over ? 'var(--danger)' : 'var(--green)'}`,
                          borderRadius: '3px',
                          fontSize: '11px',
                          padding: '1px 4px',
                          height: 'fit-content',
                        }}
                      >
                        {pl.plant.name} ×{pl.quantity}
                        <span style={{ color: 'var(--text-faint)' }}>{info}</span>
                        {over && <span title="More than the bed fits"> ⚠</span>}{' '}
                        <button
                          onClick={() => removePlacement(pl.id)}
                          title="Remove from bed"
                          style={{ fontSize: '10px' }}
                        >
                          ✕
                        </button>
                      </span>
                    );
                  })}
                </BedBox>

                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  <input
                    key={`${bed.id}-len-${bedUnit}`}
                    type="number"
                    defaultValue={cmToUnit(bed.lengthCm, bedUnit)}
                    size={5}
                    title="Length — edit and click away to resize"
                    onBlur={(e) => updateBed(bed.id, { lengthCm: unitToCm(e.target.value, bedUnit) })}
                  />
                  {' × '}
                  <input
                    key={`${bed.id}-wid-${bedUnit}`}
                    type="number"
                    defaultValue={cmToUnit(bed.widthCm, bedUnit)}
                    size={5}
                    title="Width — edit and click away to resize"
                    onBlur={(e) => updateBed(bed.id, { widthCm: unitToCm(e.target.value, bedUnit) })}
                  />{' '}
                  {bedUnit}
                  {' · '}
                  {bed.bedType}, {bed.sun} sun{' '}
                  <button onClick={() => removeBed(bed.id)} title="Delete this bed">
                    Remove bed
                  </button>
                </div>

                {/* Per-bed sun mapping (feature 37) */}
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
                  ☀ Observed sun:{' '}
                  <input
                    type="number" min="0" max="16" step="0.5"
                    value={sunHours[bed.id] ?? ''}
                    placeholder="h/day"
                    title="Log how many hours of direct sun this bed actually gets"
                    onChange={(e) => setBedSunHours(bed.id, e.target.value)}
                    style={{ width: 56 }}
                  />{' '}
                  h/day
                  {sunLevelFromHours(sunHours[bed.id]) && (
                    <span style={{ color: 'var(--green-bright)' }}>
                      {' '}→ {SUN_LEVEL_LABEL[sunLevelFromHours(sunHours[bed.id])]}
                      {sunLevelFromHours(sunHours[bed.id]) !== bed.sun && ' (used for auto-plan)'}
                    </span>
                  )}
                </div>

                {sfgOn && (
                  <div style={{ fontSize: '11px', color: 'var(--text-faint)', marginTop: '2px' }}>
                    {squares.cols} × {squares.rows} = {squares.total} square feet
                  </div>
                )}

                {/* Smart auto-planner (Phase 11) */}
                <div style={{ marginTop: '8px' }}>
                  <button
                    className="primary"
                    style={{ fontSize: '12px' }}
                    onClick={() => (planBedId === bed.id ? (setPlanBedId(null), setPlan(null)) : openPlan(bed))}
                  >
                    ✨ {planBedId === bed.id ? 'Close planner' : 'Auto-plan this bed'}
                  </button>
                </div>
                {planBedId === bed.id && plan && (
                  <div className="autoplan-panel">
                    <div className="ap-head">
                      <strong>Suggested plan</strong>
                      <select value={planGoal} onChange={(e) => changeGoal(bed, e.target.value)}>
                        <option value="all">Balanced</option>
                        <option value="vegetable">Vegetables</option>
                        <option value="herb">Herbs</option>
                        <option value="flower">Flowers</option>
                        <option value="pollinator">Pollinator</option>
                      </select>
                    </div>
                    {plan.items.length === 0 ? (
                      <p className="ap-empty">{plan.notes[0]}</p>
                    ) : (
                      <>
                        <ul className="ap-items">
                          {plan.items.map((it) => (
                            <li key={it.plantId}>
                              <span className="ap-qty">×{it.quantity}</span>
                              <span className="ap-name">{it.name}</span>
                              {it.reasons.length > 0 && (
                                <span className="ap-reason">{it.reasons.join(' · ')}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                        <div className="ap-notes">
                          {plan.notes.map((n, i) => <div key={i}>{n}</div>)}
                        </div>
                        <div className="ap-actions">
                          <button className="primary" disabled={applying} onClick={() => applyPlan(bed)}>
                            {applying ? 'Applying…' : 'Apply to bed'}
                          </button>
                          <button disabled={applying} onClick={() => shufflePlan(bed)}>↻ Shuffle</button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {hints.length > 0 && (
                  <ul style={{ fontSize: '11px', margin: '4px 0 0', paddingLeft: '18px' }}>
                    {hints.map((h, i) => (
                      <li
                        key={i}
                        style={{ color: h.type === 'avoid' ? 'var(--danger)' : 'var(--green-bright)' }}
                      >
                        {h.type === 'avoid' ? '⚠' : '✓'} {h.a} & {h.b} —{' '}
                        {h.type === 'avoid' ? 'keep apart' : 'good companions'}
                      </li>
                    ))}
                  </ul>
                )}

                {/* Crop-rotation warnings */}
                {rotation.warnings.length > 0 && (
                  <ul style={{ fontSize: '11px', margin: '4px 0 0', paddingLeft: '18px' }}>
                    {rotation.warnings.map((w, i) => (
                      <li key={i} style={{ color: 'var(--danger)' }}>
                        ⟳ {w.plant} ({w.family}) — this family grew here in {w.lastGrown};
                        rotate it to another bed.
                      </li>
                    ))}
                  </ul>
                )}

                {/* Planting history */}
                <div style={{ marginTop: '4px' }}>
                  <button
                    onClick={() => setOpenHistoryId(historyOpen ? null : bed.id)}
                    style={{ fontSize: '11px' }}
                  >
                    {historyOpen ? '▾' : '▸'} Planting history ({bed.history.length})
                  </button>
                </div>
                {historyOpen && (
                  <div
                    style={{
                      fontSize: '11px',
                      background: 'var(--glass-bg-2)',
                      borderRadius: '6px',
                      padding: '8px',
                      marginTop: '4px',
                    }}
                  >
                    {bed.history.length === 0 ? (
                      <p style={{ margin: '0 0 6px' }}>
                        No history yet — add what grew here in past years to start
                        rotation tracking.
                      </p>
                    ) : (
                      <ul style={{ margin: '0 0 6px', paddingLeft: '16px' }}>
                        {bed.history.map((h) => (
                          <li key={h.id}>
                            {h.year} — {h.plant.name}{' '}
                            <button
                              onClick={() => removeHistory(h.id)}
                              style={{ fontSize: '10px' }}
                            >
                              ✕
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div>
                      Add a past crop:{' '}
                      <input
                        type="number"
                        value={histYear}
                        onChange={(e) => setHistYear(e.target.value)}
                        size={5}
                      />{' '}
                      <select
                        value={histPlantId}
                        onChange={(e) => setHistPlantId(e.target.value)}
                      >
                        <option value="">— plant —</option>
                        {catalog.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>{' '}
                      <button onClick={() => addHistory(bed.id)}>Add</button>
                    </div>
                    <div style={{ marginTop: '6px' }}>
                      <button onClick={() => archiveBed(bed.id)}>
                        Archive current plants as {currentYear}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <h3>Add a bed</h3>
      <form onSubmit={addBed}>
        <div>
          <label>
            Name:{' '}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Bed 1"
            />
          </label>
        </div>
        <div>
          <label>
            Type:{' '}
            <select value={bedType} onChange={(e) => setBedType(e.target.value)}>
              {BED_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>{' '}
          <label>
            Sun:{' '}
            <select value={sun} onChange={(e) => setSun(e.target.value)}>
              {SUN_LEVELS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div>
          <label>
            Length ({bedUnit}):{' '}
            <input
              type="number"
              value={length}
              onChange={(e) => setLength(e.target.value)}
              size={6}
            />
          </label>{' '}
          <label>
            Width ({bedUnit}):{' '}
            <input
              type="number"
              value={width}
              onChange={(e) => setWidth(e.target.value)}
              size={6}
            />
          </label>
        </div>
        <button type="submit">Add bed</button>
      </form>

      <DragOverlay>
        {activeName ? <ChipVisual name={activeName} dragging /> : null}
      </DragOverlay>
    </DndContext>
  );
}

export default BedDesigner;
