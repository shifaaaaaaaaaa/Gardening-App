import { useState } from 'react';

// First-run onboarding. Shown on the home screen when there are no gardens yet:
// a short guided flow — name the garden, detect the hardiness zone from an
// address (reusing the zone-from-address endpoint, which also returns
// hemisphere-aware frost dates), then create the garden + this year's season in
// one go. Skippable for anyone who just wants to browse the catalog first.

const API = 'http://localhost:3001';
const CONTEXTS = [
  { value: 'patio', label: 'Patio containers' },
  { value: 'balcony', label: 'Balcony' },
  { value: 'small-plot', label: 'Small plot' },
  { value: 'raised-beds', label: 'Raised beds' },
  { value: 'allotment', label: 'Allotment' },
  { value: 'community', label: 'Community garden' },
  { value: 'homestead', label: 'Homestead' },
];

export default function Onboarding({ onNavigate, onDone, onSkip }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [context, setContext] = useState('raised-beds');
  const [addr, setAddr] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [detected, setDetected] = useState(null);
  const [detectErr, setDetectErr] = useState(null);
  const [creating, setCreating] = useState(false);

  function detect() {
    if (addr.trim().length < 2) return;
    setDetecting(true); setDetectErr(null); setDetected(null);
    fetch(`${API}/api/zone-from-address?q=${encodeURIComponent(addr.trim())}`)
      .then((r) => (r.ok ? r.json() : r.json().then((b) => Promise.reject(b))))
      .then(setDetected)
      .catch((e) => setDetectErr(e?.error || 'Could not detect a zone for that place.'))
      .finally(() => setDetecting(false));
  }

  async function finish() {
    setCreating(true);
    try {
      const garden = await fetch(`${API}/api/gardens`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() || 'My Garden', context, zone: detected?.zone || null }),
      }).then((r) => r.json());

      if (detected?.latitude != null) {
        await fetch(`${API}/api/gardens/${garden.id}/location`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ latitude: detected.latitude, longitude: detected.longitude, locationName: detected.locationName }),
        });
      }
      const year = new Date().getFullYear();
      await fetch(`${API}/api/gardens/${garden.id}/seasons`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year, lastSpringFrost: detected?.lastSpringFrost || null, firstFallFrost: detected?.firstFallFrost || null }),
      });
      setStep(3);
      onDone?.();
    } catch {
      setStep(3);
    } finally { setCreating(false); }
  }

  return (
    <div className="onb">
      <div className="onb-card glass">
        <div className="onb-progress">
          {[1, 2, 3].map((n) => <span key={n} className={`onb-dot${step >= n ? ' on' : ''}`} />)}
        </div>

        {step === 1 && (
          <>
            <h1>Welcome — let's set up your first garden</h1>
            <p className="onb-sub">Two quick questions and you're planting.</p>
            <label className="onb-field">
              <span>What will you call it?</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Backyard beds" autoFocus />
            </label>
            <label className="onb-field">
              <span>What kind of space is it?</span>
              <select value={context} onChange={(e) => setContext(e.target.value)}>
                {CONTEXTS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </label>
            <div className="onb-actions">
              <button className="onb-skip" onClick={onSkip}>Skip for now</button>
              <button className="onb-next" onClick={() => setStep(2)} disabled={!name.trim()}>Next</button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1>Where do you garden?</h1>
            <p className="onb-sub">We'll find your hardiness zone and frost dates automatically — they anchor every planting date.</p>
            <div className="onb-detect">
              <input
                value={addr}
                onChange={(e) => setAddr(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && detect()}
                placeholder="City, postal/zip code, or address"
              />
              <button onClick={detect} disabled={detecting}>{detecting ? 'Finding…' : 'Detect zone'}</button>
            </div>
            {detectErr && <p className="onb-err">{detectErr}</p>}
            {detected && (
              <div className="onb-detected">
                <strong>Zone {detected.zone}</strong>
                <span>{detected.locationName}</span>
                <span>
                  {detected.hemisphere === 'southern' ? 'Southern hemisphere · ' : ''}
                  last frost {detected.lastSpringFrost || '—'} · first fall frost {detected.firstFallFrost || '—'}
                </span>
              </div>
            )}
            <div className="onb-actions">
              <button className="onb-skip" onClick={() => setStep(1)}>Back</button>
              <button className="onb-next" onClick={finish} disabled={creating}>
                {creating ? 'Creating…' : detected ? 'Create my garden' : 'Skip location & create'}
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h1>You're all set 🌱</h1>
            <p className="onb-sub">Your garden and this year's season are ready. Where to next?</p>
            <div className="onb-next-grid">
              <button onClick={() => { onSkip?.(); onNavigate('plants'); }}>Browse the plant catalog</button>
              <button onClick={() => { onSkip?.(); onNavigate('calendar'); }}>Plan your planting calendar</button>
              <button onClick={() => { onSkip?.(); onNavigate('designer'); }}>Design your beds</button>
              <button onClick={() => { onSkip?.(); onNavigate('today'); }}>Go to my dashboard</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
