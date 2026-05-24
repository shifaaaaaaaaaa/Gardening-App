import { useState, useEffect } from 'react';
import { useUnits } from './UnitsContext';
import { formatLength, lengthUnitLabel, toCm, fromCm } from './units';

const API = 'http://localhost:3001';

// How many screen pixels represent one real centimetre. A fixed
// factor means every bed on the canvas is drawn to the same scale,
// so their relative sizes are honest.
const PX_PER_CM = 0.6;

const BED_TYPES = ['raised', 'in-ground', 'container'];
const SUN_LEVELS = ['full', 'part', 'shade'];

function BedDesigner() {
  const { system } = useUnits();
  const [gardens, setGardens] = useState([]);
  const [selectedGardenId, setSelectedGardenId] = useState('');
  const [loading, setLoading] = useState(true);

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
    load().then(() => setLoading(false));
  }, []);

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
        // The gardener typed in their own units; store centimetres.
        lengthCm: toCm(length, system),
        widthCm: toCm(width, system),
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

  // Change a bed (dimensions, type, sun...) then reload so the
  // canvas redraws it to its new scale.
  function updateBed(id, changes) {
    fetch(`${API}/api/beds/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    }).then(load);
  }

  if (loading) return <p>Loading the designer…</p>;
  if (gardens.length === 0) {
    return <p>Create a garden first (in the My Gardens tab).</p>;
  }

  const garden = gardens.find((g) => g.id === selectedGardenId);
  const unit = lengthUnitLabel(system);

  return (
    <div>
      <h2>Garden designer</h2>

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
      </label>

      {/* Beds drawn to scale */}
      {!garden || garden.beds.length === 0 ? (
        <p>No beds in this garden yet. Add one below.</p>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', marginTop: '16px' }}>
          {garden.beds.map((bed) => (
            <div key={bed.id}>
              <div
                style={{
                  width: `${bed.lengthCm * PX_PER_CM}px`,
                  height: `${bed.widthCm * PX_PER_CM}px`,
                  background: '#e4ead9',
                  border: '2px solid #9cae86',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '13px',
                  color: '#4d5a3e',
                }}
              >
                {bed.name}
              </div>
              <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                <input
                  key={`${bed.id}-len-${system}`}
                  type="number"
                  defaultValue={fromCm(bed.lengthCm, system)}
                  size={5}
                  title="Length — edit and click away to resize"
                  onBlur={(e) => updateBed(bed.id, { lengthCm: toCm(e.target.value, system) })}
                />
                {' × '}
                <input
                  key={`${bed.id}-wid-${system}`}
                  type="number"
                  defaultValue={fromCm(bed.widthCm, system)}
                  size={5}
                  title="Width — edit and click away to resize"
                  onBlur={(e) => updateBed(bed.id, { widthCm: toCm(e.target.value, system) })}
                />{' '}
                {unit}
                {' · '}
                {bed.bedType}, {bed.sun} sun{' '}
                <button onClick={() => removeBed(bed.id)} title="Remove bed">
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add-a-bed form */}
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
            Length ({unit}):{' '}
            <input
              type="number"
              value={length}
              onChange={(e) => setLength(e.target.value)}
              size={6}
            />
          </label>{' '}
          <label>
            Width ({unit}):{' '}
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
    </div>
  );
}

export default BedDesigner;
