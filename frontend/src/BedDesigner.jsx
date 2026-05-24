import { useState, useEffect } from 'react';
import { DndContext, DragOverlay, useDraggable, useDroppable } from '@dnd-kit/core';
import { useUnits } from './UnitsContext';
import { lengthUnitsFor, defaultBedUnit, unitToCm, cmToUnit } from './units';

const API = 'http://localhost:3001';
const BED_TYPES = ['raised', 'in-ground', 'container'];
const SUN_LEVELS = ['full', 'part', 'shade'];

// The plain look of a plant chip — used both for the palette chip and
// for the floating copy that follows the cursor while dragging.
function ChipVisual({ name, dragging }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '3px 8px',
        background: '#eef2e6',
        border: '1px solid #c4d2b2',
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

// A draggable plant chip in the palette. While it is being dragged the
// real motion is shown by the DragOverlay, so the chip itself only dims.
function PlantChip({ plant }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `plant-${plant.id}`,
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

// A bed that plants can be dropped onto.
function BedBox({ bed, pxPerCm, children }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `bed-${bed.id}`,
    data: { bedId: bed.id },
  });
  return (
    <div
      ref={setNodeRef}
      style={{
        width: `${Math.max(90, bed.lengthCm * pxPerCm)}px`,
        height: `${Math.max(60, bed.widthCm * pxPerCm)}px`,
        background: isOver ? '#cfe4bd' : '#e4ead9',
        border: '2px solid #9cae86',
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
  const [gardens, setGardens] = useState([]);
  const [selectedGardenId, setSelectedGardenId] = useState('');
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [bedUnit, setBedUnit] = useState(defaultBedUnit(system));
  const [activeName, setActiveName] = useState(null);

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
    fetch(`${API}/api/beds/${id}`, { method: 'DELETE' }).then(load);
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

  function handleDragStart(event) {
    setActiveName(event.active.data.current?.name || null);
  }

  function handleDragCancel() {
    setActiveName(null);
  }

  // Fires when a plant chip is dropped. If it landed on a bed, place it.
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

  // One scale for the whole garden, shrunk so the biggest bed fits.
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
        </label>
      </div>

      <h3>Plant palette</h3>
      <p style={{ fontSize: '12px', color: '#888', margin: '2px 0' }}>
        Drag a plant onto a bed below to place it.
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
          border: '1px solid #ddd',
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
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
          {beds.map((bed) => (
            <div key={bed.id}>
              <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '3px' }}>
                {bed.name}
              </div>
              <BedBox bed={bed} pxPerCm={pxPerCm}>
                {bed.placements.map((pl) => (
                  <span
                    key={pl.id}
                    style={{
                      background: '#fff',
                      border: '1px solid #b9c8a4',
                      borderRadius: '3px',
                      fontSize: '11px',
                      padding: '1px 4px',
                      height: 'fit-content',
                    }}
                  >
                    {pl.plant.name} ×{pl.quantity}{' '}
                    <button
                      onClick={() => removePlacement(pl.id)}
                      title="Remove from bed"
                      style={{ fontSize: '10px' }}
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </BedBox>
              <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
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
            </div>
          ))}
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

      {/* The floating copy that follows the cursor while dragging. */}
      <DragOverlay>
        {activeName ? <ChipVisual name={activeName} dragging /> : null}
      </DragOverlay>
    </DndContext>
  );
}

export default BedDesigner;
