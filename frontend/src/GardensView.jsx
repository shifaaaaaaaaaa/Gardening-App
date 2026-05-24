import { useState, useEffect } from 'react';

// The kinds of growing space the app supports.
const CONTEXTS = [
  { value: 'patio', label: 'Patio' },
  { value: 'balcony', label: 'Balcony' },
  { value: 'small-plot', label: 'Small plot' },
  { value: 'raised-beds', label: 'Raised beds' },
  { value: 'allotment', label: 'Allotment' },
  { value: 'community', label: 'Community garden' },
  { value: 'homestead', label: 'Homestead' },
];

const API = 'http://localhost:3001';

function GardensView() {
  const [gardens, setGardens] = useState([]);
  const [zones, setZones] = useState([]);
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  // Fields for the "create a garden" form.
  const [name, setName] = useState('');
  const [context, setContext] = useState('small-plot');
  const [zone, setZone] = useState('');

  // Fields for the "add a season" form.
  const [seasonYear, setSeasonYear] = useState(new Date().getFullYear());
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');

  // Fields for the "add a seed packet" form.
  const [seedPlantId, setSeedPlantId] = useState('');
  const [seedPackets, setSeedPackets] = useState(1);
  const [seedNotes, setSeedNotes] = useState('');

  // Load gardens, the zone list, and the plant catalog once, when the view opens.
  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/gardens`).then((r) => r.json()),
      fetch(`${API}/api/zones`).then((r) => r.json()),
      fetch(`${API}/api/plants`).then((r) => r.json()),
    ]).then(([gardenData, zoneData, plantData]) => {
      setGardens(gardenData);
      setZones(zoneData);
      setPlants(plantData);
      setLoading(false);
    });
  }, []);

  // Re-fetch the gardens after any change, so the screen always shows the truth.
  function reloadGardens() {
    return fetch(`${API}/api/gardens`)
      .then((r) => r.json())
      .then(setGardens);
  }

  function createGarden(e) {
    e.preventDefault(); // stop the browser from reloading the page on submit
    if (!name.trim()) return;
    fetch(`${API}/api/gardens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, context, zone: zone || null }),
    })
      .then((r) => r.json())
      .then(() => {
        setName('');
        setContext('small-plot');
        setZone('');
        reloadGardens();
      });
  }

  function changeZone(garden, newZone) {
    fetch(`${API}/api/gardens/${garden.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ zone: newZone }),
    })
      .then((r) => r.json())
      .then(reloadGardens);
  }

  function addSeason(garden) {
    // Pre-fill the new season's frost dates from the garden's zone defaults.
    const zoneInfo = zones.find((z) => z.zone === garden.zone);
    fetch(`${API}/api/gardens/${garden.id}/seasons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        year: Number(seasonYear),
        lastSpringFrost: zoneInfo ? zoneInfo.lastSpringFrost : null,
        firstFallFrost: zoneInfo ? zoneInfo.firstFallFrost : null,
        budgetMin: budgetMin || null,
        budgetMax: budgetMax || null,
      }),
    })
      .then((r) => r.json())
      .then(() => {
        setBudgetMin('');
        setBudgetMax('');
        reloadGardens();
      });
  }

  // One function handles every editable field on a season.
  function updateSeasonField(season, field, value) {
    fetch(`${API}/api/seasons/${season.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: value }),
    })
      .then((r) => r.json())
      .then(reloadGardens);
  }

  function removeSeason(season) {
    // A season is a bigger thing to delete than a seed packet, so confirm first.
    if (!window.confirm(`Remove the ${season.year} season?`)) return;
    fetch(`${API}/api/seasons/${season.id}`, { method: 'DELETE' }).then(reloadGardens);
  }

  function addSeed(garden) {
    if (!seedPlantId) return;
    fetch(`${API}/api/gardens/${garden.id}/seeds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        plantId: seedPlantId,
        packets: Number(seedPackets) || 1,
        notes: seedNotes,
      }),
    })
      .then((r) => r.json())
      .then(() => {
        setSeedPlantId('');
        setSeedPackets(1);
        setSeedNotes('');
        reloadGardens();
      });
  }

  function removeSeed(entry) {
    fetch(`${API}/api/seeds/${entry.id}`, { method: 'DELETE' }).then(reloadGardens);
  }

  if (loading) {
    return <p>Loading your gardens…</p>;
  }

  const selected = gardens.find((g) => g.id === selectedId);

  // ----- One garden's detail page -----
  if (selected) {
    const zoneInfo = zones.find((z) => z.zone === selected.zone);
    return (
      <div>
        <button onClick={() => setSelectedId(null)}>← Back to all gardens</button>
        <h2>{selected.name}</h2>
        <p>
          {CONTEXTS.find((c) => c.value === selected.context)?.label || selected.context}
        </p>

        <h3>Hardiness zone</h3>
        <select
          value={selected.zone || ''}
          onChange={(e) => changeZone(selected, e.target.value)}
        >
          <option value="">— not set —</option>
          {zones.map((z) => (
            <option key={z.zone} value={z.zone}>
              Zone {z.zone}
            </option>
          ))}
        </select>
        {zoneInfo && (
          <p>
            Zone {zoneInfo.zone} default frost dates: last spring frost{' '}
            {zoneInfo.lastSpringFrost || 'none'}, first fall frost{' '}
            {zoneInfo.firstFallFrost || 'none'} (about {zoneInfo.growingDays} growing days).
          </p>
        )}

        <h3>Seasons</h3>
        {selected.seasons.length === 0 ? (
          <p>No seasons yet.</p>
        ) : (
          <ul>
            {selected.seasons.map((s) => (
              <li key={s.id}>
                <strong>{s.year}</strong>{' '}
                <button onClick={() => removeSeason(s)}>Remove season</button>
                <div>
                  Last spring frost:{' '}
                  <input
                    defaultValue={s.lastSpringFrost || ''}
                    placeholder="MM-DD"
                    size={6}
                    onBlur={(e) => updateSeasonField(s, 'lastSpringFrost', e.target.value)}
                  />{' '}
                  First fall frost:{' '}
                  <input
                    defaultValue={s.firstFallFrost || ''}
                    placeholder="MM-DD"
                    size={6}
                    onBlur={(e) => updateSeasonField(s, 'firstFallFrost', e.target.value)}
                  />
                </div>
                <div>
                  Budget: $
                  <input
                    type="number"
                    defaultValue={s.budgetMin ?? ''}
                    placeholder="min"
                    size={5}
                    onBlur={(e) => updateSeasonField(s, 'budgetMin', e.target.value)}
                  />{' '}
                  – $
                  <input
                    type="number"
                    defaultValue={s.budgetMax ?? ''}
                    placeholder="max"
                    size={5}
                    onBlur={(e) => updateSeasonField(s, 'budgetMax', e.target.value)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}

        <div>
          <label>
            Add a season — year:{' '}
            <input
              type="number"
              value={seasonYear}
              onChange={(e) => setSeasonYear(e.target.value)}
              size={6}
            />
          </label>{' '}
          <label>
            budget $
            <input
              type="number"
              value={budgetMin}
              onChange={(e) => setBudgetMin(e.target.value)}
              placeholder="min"
              size={5}
            />
            {' – $'}
            <input
              type="number"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
              placeholder="max"
              size={5}
            />
          </label>{' '}
          <button onClick={() => addSeason(selected)}>Add this season</button>
        </div>

        <h3>Seed inventory</h3>
        {selected.seedInventory.length === 0 ? (
          <p>No seed packets recorded yet.</p>
        ) : (
          <ul>
            {selected.seedInventory.map((entry) => (
              <li key={entry.id}>
                <strong>{entry.plant ? entry.plant.name : entry.plantId}</strong> —{' '}
                {entry.packets} packet(s)
                {entry.notes ? ` · ${entry.notes}` : ''}{' '}
                <button onClick={() => removeSeed(entry)}>Remove</button>
              </li>
            ))}
          </ul>
        )}
        <div>
          <select value={seedPlantId} onChange={(e) => setSeedPlantId(e.target.value)}>
            <option value="">— choose a plant —</option>
            {plants.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>{' '}
          <input
            type="number"
            value={seedPackets}
            onChange={(e) => setSeedPackets(e.target.value)}
            size={4}
          />{' '}
          packet(s){' '}
          <input
            value={seedNotes}
            onChange={(e) => setSeedNotes(e.target.value)}
            placeholder="notes (optional)"
          />{' '}
          <button onClick={() => addSeed(selected)}>Add seeds</button>
        </div>
      </div>
    );
  }

  // ----- The list of all gardens, plus the create form -----
  return (
    <div>
      <h2>My Gardens</h2>
      {gardens.length === 0 ? (
        <p>No gardens yet — create your first one below.</p>
      ) : (
        <ul>
          {gardens.map((g) => (
            <li key={g.id}>
              <button onClick={() => setSelectedId(g.id)}>{g.name}</button>{' '}
              — {CONTEXTS.find((c) => c.value === g.context)?.label || g.context}
              {g.zone ? `, zone ${g.zone}` : ''} · {g.seasons.length} season(s) ·{' '}
              {g.seedInventory.length} seed entry(ies)
            </li>
          ))}
        </ul>
      )}

      <h3>Create a garden</h3>
      <form onSubmit={createGarden}>
        <div>
          <label>
            Name:{' '}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Backyard beds"
            />
          </label>
        </div>
        <div>
          <label>
            Type of space:{' '}
            <select value={context} onChange={(e) => setContext(e.target.value)}>
              {CONTEXTS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div>
          <label>
            Hardiness zone:{' '}
            <select value={zone} onChange={(e) => setZone(e.target.value)}>
              <option value="">— choose later —</option>
              {zones.map((z) => (
                <option key={z.zone} value={z.zone}>
                  Zone {z.zone}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit">Create garden</button>
      </form>
    </div>
  );
}

export default GardensView;
