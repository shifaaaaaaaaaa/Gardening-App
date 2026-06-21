import { useState, useEffect } from 'react';
import { fileToShrunkenDataUrl } from './imageUtils';

// Feature 33 — seed-packet OCR scan.
//
// Photograph a seed packet; the Garden Assistant's vision model reads off the
// crop, variety, days-to-maturity and sow timing into a DRAFT the gardener
// confirms before it's saved to the seed inventory. A clean stub like the
// Assistant and Perenual: until an OpenRouter key is set it shows a friendly
// "not set up" note and nothing else breaks. Never auto-saves (honours the
// project's verify-before-populate rule).

const API = 'http://localhost:3001';

export default function SeedPacketScanner() {
  const [configured, setConfigured] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [draft, setDraft] = useState(null);
  const [preview, setPreview] = useState(null);
  const [gardens, setGardens] = useState([]);
  const [gardenId, setGardenId] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/assistant/status`).then((r) => r.json())
      .then((s) => setConfigured(!!s.configured)).catch(() => setConfigured(false));
    fetch(`${API}/api/gardens`).then((r) => r.json())
      .then((g) => { setGardens(g || []); if (g && g[0]) setGardenId(g[0].id); })
      .catch(() => {});
  }, []);

  async function onPick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null); setDraft(null); setSaved(false); setBusy(true);
    try {
      const dataUrl = await fileToShrunkenDataUrl(file);
      setPreview(dataUrl);
      const res = await fetch(`${API}/api/seed-packet/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: dataUrl }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.detail || body.error || 'Scan failed');
      if (!body.readable) { setError("Couldn't read that packet — try a sharper, well-lit photo of the front."); }
      else setDraft(body);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function addToInventory() {
    if (!draft?.matchedPlant || !gardenId) return;
    const noteBits = [draft.variety, draft.daysToMaturity ? `${draft.daysToMaturity} days` : null, draft.sowTiming, draft.notes]
      .filter(Boolean).join(' · ');
    try {
      const res = await fetch(`${API}/api/gardens/${gardenId}/seeds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plantId: draft.matchedPlant.id, packets: 1, notes: noteBits }),
      });
      if (!res.ok) throw new Error('Could not save to the inventory');
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
  }

  if (configured === false) {
    return (
      <section className="glass ss-card">
        <h2>Scan a seed packet</h2>
        <p className="ss-empty">
          Photograph a seed packet and have its crop, variety, and timing read off automatically.
          This uses the Garden Assistant's vision model, which isn't set up yet — add an
          <code> OPENROUTER_API_KEY</code> in <code>backend/.env</code> (a free model works) and restart to enable it.
        </p>
      </section>
    );
  }

  return (
    <section className="glass ss-card">
      <h2>Scan a seed packet</h2>
      <p className="ss-lead" style={{ marginBottom: 12 }}>
        Snap the front of a packet; the reading is a draft you confirm before it joins your seed inventory.
      </p>
      <label className="sp-upload">
        <input type="file" accept="image/*" capture="environment" onChange={onPick} hidden />
        {busy ? 'Reading…' : 'Choose or take a photo'}
      </label>
      {preview && <img className="sp-preview" src={preview} alt="Seed packet" />}
      {error && <p className="sp-error">{error}</p>}

      {draft && (
        <div className="sp-draft">
          <div className="sp-row"><span>Crop</span><strong>{draft.plantName || '—'}</strong></div>
          <div className="sp-row"><span>Variety</span><strong>{draft.variety || '—'}</strong></div>
          <div className="sp-row"><span>Days to maturity</span><strong>{draft.daysToMaturity ?? '—'}</strong></div>
          <div className="sp-row"><span>Sow timing</span><strong>{draft.sowTiming || '—'}</strong></div>
          {draft.spacing && <div className="sp-row"><span>Spacing</span><strong>{draft.spacing}</strong></div>}
          {draft.notes && <div className="sp-row"><span>Notes</span><strong>{draft.notes}</strong></div>}

          {saved ? (
            <p className="sp-saved">Added to your seed inventory.</p>
          ) : draft.matchedPlant ? (
            <div className="sp-confirm">
              <span>Add <strong>{draft.matchedPlant.name}</strong> to</span>
              <select value={gardenId} onChange={(e) => setGardenId(e.target.value)}>
                {gardens.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
              <button className="primary" onClick={addToInventory} disabled={!gardenId}>Add to seed inventory</button>
            </div>
          ) : (
            <p className="sp-nomatch">No catalog match for “{draft.plantName}” — note the details and add it manually.</p>
          )}
        </div>
      )}
    </section>
  );
}
