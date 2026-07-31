import { useState, useEffect } from 'react';
import { useToast } from './ToastContext';
import API from './api';
import GardenCollaboration from './GardenCollaboration';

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


function GardensView() {
  const { undoToast } = useToast();
  const [gardens, setGardens] = useState([]);
  const [zones, setZones] = useState([]);
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [shareError, setShareError] = useState('');

  async function copyShareLink(gardenId) {
    setShareCopied(false);
    setShareError('');
    try {
      const response = await fetch(`${API}/api/gardens/${gardenId}/share`, { method: 'POST' });
      if (!response.ok) throw new Error('Could not create the sharing link.');
      const { shareToken } = await response.json();
      const url = `${window.location.origin}${window.location.pathname}?share=${encodeURIComponent(shareToken)}`;
      await navigator.clipboard.writeText(url);
      await reloadGardens();
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch {
      setShareCopied(false);
      setShareError('Could not copy the sharing link. Please try again.');
    }
  }

  async function stopSharing(garden) {
    const confirmed = window.confirm(
      `Stop sharing "${garden.name}"? The current public link will stop working immediately.`,
    );
    if (!confirmed) return;

    setShareCopied(false);
    setShareError('');
    try {
      const response = await fetch(`${API}/api/gardens/${garden.id}/share`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Could not revoke the sharing link.');
      await reloadGardens();
    } catch {
      setShareError('Could not stop sharing. Please try again.');
    }
  }

  // Fields for the "create a garden" form.
  const [name, setName] = useState('');
  const [context, setContext] = useState('small-plot');
  const [zone, setZone] = useState('');
  // Address-based zone detection (so you don't have to guess the zone).
  const [detectAddr, setDetectAddr] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [detectInfo, setDetectInfo] = useState(null);

  // Fields for the "add a season" form.
  const [seasonYear, setSeasonYear] = useState(new Date().getFullYear());
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');

  // Fields for the "add a seed packet" form.
  const [seedPlantId, setSeedPlantId] = useState('');
  const [seedPackets, setSeedPackets] = useState(1);
  const [seedNotes, setSeedNotes] = useState('');

  // Fields for the "add a soil test" form. All readings are strings so
  // the gardener can write either lab numbers or low/med/high labels.
  const [stDate, setStDate] = useState(() => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  });
  const [stBedId, setStBedId] = useState('');
  const [stPh, setStPh] = useState('');
  const [stN, setStN] = useState('');
  const [stP, setStP] = useState('');
  const [stK, setStK] = useState('');
  const [stOM, setStOM] = useState('');
  const [stNotes, setStNotes] = useState('');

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

  // Look up the hardiness zone from a typed address, and fill the zone field.
  function detectZone() {
    const q = detectAddr.trim();
    if (q.length < 2) return;
    setDetecting(true);
    setDetectInfo(null);
    fetch(`${API}/api/zone-from-address?q=${encodeURIComponent(q)}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) { setDetectInfo({ error: d.error || 'Could not detect the zone.' }); return; }
        setZone(d.zone);
        setDetectInfo(d);
      })
      .catch(() => setDetectInfo({ error: 'Network error — is the backend running?' }))
      .finally(() => setDetecting(false));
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
    if (!window.confirm(`Remove the ${season.year} season? Its plantings and tasks will go with it.`)) return;
    fetch(`${API}/api/seasons/${season.id}`, { method: 'DELETE' }).then(reloadGardens);
  }

  function removePlanting(planting) {
    if (!window.confirm(`Remove ${planting.plant?.name || 'this planting'}? It will also come off any bed where it's placed.`)) return;
    fetch(`${API}/api/plantings/${planting.id}`, { method: 'DELETE' }).then(reloadGardens);
  }

  function removeGarden(garden) {
    // Deferred delete with an Undo window. We remove the garden from the UI
    // immediately and leave the detail view; the real (cascading) DELETE only
    // fires when the toast times out. Undo simply reloads — the garden is still
    // on the server until then — so nothing is lost.
    setSelectedId(null);
    setGardens((gs) => gs.filter((g) => g.id !== garden.id));
    undoToast(`Removed "${garden.name}".`, {
      onCommit: () => fetch(`${API}/api/gardens/${garden.id}`, { method: 'DELETE' }),
      onUndo: () => reloadGardens(),
    });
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

  function addSoilTest(garden) {
    // A date is the only required field — everything else is optional.
    fetch(`${API}/api/gardens/${garden.id}/soil-tests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: stDate,
        bedId: stBedId || null,
        ph: stPh,
        nitrogen: stN,
        phosphorus: stP,
        potassium: stK,
        organicMatter: stOM,
        notes: stNotes,
      }),
    }).then(() => {
      setStPh('');
      setStN('');
      setStP('');
      setStK('');
      setStOM('');
      setStNotes('');
      setStBedId('');
      reloadGardens();
    });
  }

  function removeSoilTest(test) {
    if (!window.confirm('Remove this soil test?')) return;
    fetch(`${API}/api/soil-tests/${test.id}`, { method: 'DELETE' }).then(reloadGardens);
  }

  if (loading) {
    return <p>Loading your gardens…</p>;
  }

  const selected = gardens.find((g) => g.id === selectedId);

  // ----- One garden's detail page -----
  if (selected) {
    const zoneInfo = zones.find((z) => z.zone === selected.zone);
    const isOwner = selected.access?.isOwner ?? true;
    return (
      <div>
        <button onClick={() => setSelectedId(null)}>← Back to all gardens</button>
        <div className="garden-title-row">
          <h2>{selected.name}</h2>
          {!isOwner && <span className="collaboration-role">Shared with you · editor</span>}
          {isOwner && (
            <button
              className="share-link-btn"
              onClick={() => copyShareLink(selected.id)}
              title="Copy a public read-only link to this garden"
            >
              {shareCopied ? 'Link copied' : 'Share (read-only)'}
            </button>
          )}
          {isOwner && selected.shareToken && (
            <button
              className="share-link-btn share-link-revoke"
              onClick={() => stopSharing(selected)}
              title="Disable the current public link"
            >
              Stop sharing
            </button>
          )}
        </div>
        {shareError && <p className="form-error" role="alert">{shareError}</p>}
        <p>
          {CONTEXTS.find((c) => c.value === selected.context)?.label || selected.context}
        </p>

        <GardenCollaboration
          garden={selected}
          onChanged={reloadGardens}
          onLeft={async () => {
            setSelectedId(null);
            await reloadGardens();
          }}
        />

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
                {/* Read-through of this season's plantings, so My Gardens, */}
                {/* the Calendar, and the Designer all show the same truth. */}
                <div style={{ marginTop: 4 }}>
                  <em>Plantings ({s.plantings.length}):</em>{' '}
                  {s.plantings.length === 0 ? (
                    <span style={{ color: 'var(--text-faint)' }}>none yet — add from Calendar or Designer.</span>
                  ) : (
                    <ul style={{ marginTop: 4 }}>
                      {s.plantings.map((p) => (
                        <li key={p.id}>
                          {p.plant?.name || p.plantId}
                          {p.variety ? ` (${p.variety.name})` : ''}
                          {p.method ? ` · ${p.method}` : ''}
                          {p.tasks?.length ? ` · ${p.tasks.length} task(s)` : ''}{' '}
                          <button
                            onClick={() => removePlanting(p)}
                            title="Remove planting (and its bed placements + tasks)"
                            style={{ fontSize: '11px' }}
                          >
                            ✕
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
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

        <h3>Beds</h3>
        {selected.beds.length === 0 ? (
          <p>No beds yet — design them in the Designer tab.</p>
        ) : (
          <ul>
            {selected.beds.map((bed) => (
              <li key={bed.id}>
                {bed.name} — {bed.placements.length} plant placement(s)
              </li>
            ))}
          </ul>
        )}
        <p style={{ fontSize: '12px', color: 'var(--text-faint)' }}>
          Beds and their plant placements are designed in the Designer tab.
        </p>

        <h3>Soil tests</h3>
        {(!selected.soilTests || selected.soilTests.length === 0) ? (
          <p style={{ color: 'var(--text-faint)', fontSize: 13 }}>
            No soil tests yet. Record a pH reading or a full NPK panel below to track soil
            health year over year.
          </p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {selected.soilTests.map((t) => (
              <li
                key={t.id}
                style={{ padding: '6px 0', borderBottom: '1px solid var(--glass-brd)', fontSize: 13 }}
              >
                <strong>
                  {new Date(t.date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </strong>
                {t.bed ? ` · ${t.bed.name}` : ' · whole garden'}
                {t.ph ? ` · pH ${t.ph}` : ''}
                {t.nitrogen ? ` · N ${t.nitrogen}` : ''}
                {t.phosphorus ? ` · P ${t.phosphorus}` : ''}
                {t.potassium ? ` · K ${t.potassium}` : ''}
                {t.organicMatter ? ` · OM ${t.organicMatter}` : ''}
                {t.notes ? ` — ${t.notes}` : ''}{' '}
                <button
                  onClick={() => removeSoilTest(t)}
                  title="Remove this soil test"
                  style={{ fontSize: '11px' }}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
        <div style={{ marginTop: 8, padding: '10px 12px', background: 'var(--glass-bg-2)', borderRadius: 6 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <label>
              Date:{' '}
              <input
                type="date"
                value={stDate}
                onChange={(e) => setStDate(e.target.value)}
              />
            </label>
            <label>
              Bed (optional):{' '}
              <select value={stBedId} onChange={(e) => setStBedId(e.target.value)}>
                <option value="">— whole garden —</option>
                {selected.beds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <label>
              pH:{' '}
              <input
                value={stPh}
                onChange={(e) => setStPh(e.target.value)}
                placeholder="e.g. 6.4"
                size={6}
              />
            </label>
            <label>
              N:{' '}
              <input
                value={stN}
                onChange={(e) => setStN(e.target.value)}
                placeholder="low / 42 ppm"
                size={10}
              />
            </label>
            <label>
              P:{' '}
              <input
                value={stP}
                onChange={(e) => setStP(e.target.value)}
                placeholder="medium / 38"
                size={10}
              />
            </label>
            <label>
              K:{' '}
              <input
                value={stK}
                onChange={(e) => setStK(e.target.value)}
                placeholder="high / 180"
                size={10}
              />
            </label>
            <label>
              OM:{' '}
              <input
                value={stOM}
                onChange={(e) => setStOM(e.target.value)}
                placeholder="e.g. 5%"
                size={6}
              />
            </label>
          </div>
          <div style={{ marginTop: 8 }}>
            <label>
              Notes:{' '}
              <input
                value={stNotes}
                onChange={(e) => setStNotes(e.target.value)}
                size={40}
                placeholder="lab name, what you'll do about it…"
              />
            </label>{' '}
            <button onClick={() => addSoilTest(selected)}>Add soil test</button>
          </div>
          <div style={{ marginTop: 6, fontSize: 11, color: 'var(--text-muted)' }}>
            Tip: any field is optional. You can record just a pH reading, or paste a full lab
            panel. Use either text (low / medium / high) or numbers — both are kept as you typed.
          </div>
        </div>

        <hr style={{ margin: '24px 0' }} />
        {isOwner && (
          <button
            onClick={() => removeGarden(selected)}
            style={{ color: 'var(--danger)' }}
            title="Delete this garden and everything in it"
          >
            Remove garden
          </button>
        )}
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
              {!g.access?.isOwner ? ' · shared with you' : ''}
              {g.zone ? `, zone ${g.zone}` : ''} · {g.seasons.length} season(s) ·{' '}
              {g.beds.length} bed(s) · {g.seedInventory.length} seed entry(ies)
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
        <div style={{ marginTop: 4 }}>
          <label>
            Don't know it? Detect from your address:{' '}
            <input
              value={detectAddr}
              onChange={(e) => setDetectAddr(e.target.value)}
              placeholder="city, town, or postal code"
            />
          </label>{' '}
          <button
            type="button"
            onClick={detectZone}
            disabled={detecting || detectAddr.trim().length < 2}
          >
            {detecting ? 'Detecting…' : '📍 Detect my zone'}
          </button>
          {detectInfo && !detectInfo.error && (
            <p style={{ fontSize: 12, color: 'var(--green-bright)', margin: '5px 0 0' }}>
              ✓ {detectInfo.locationName} → <strong>Zone {detectInfo.zone}</strong>{' '}
              (avg. winter low ≈ {detectInfo.avgMinC} °C, from {detectInfo.yearsUsed} years of data)
            </p>
          )}
          {detectInfo && detectInfo.error && (
            <p style={{ fontSize: 12, color: 'var(--danger)', margin: '5px 0 0' }}>{detectInfo.error}</p>
          )}
        </div>
        <button type="submit" style={{ marginTop: 10 }}>Create garden</button>
      </form>
    </div>
  );
}

export default GardensView;
