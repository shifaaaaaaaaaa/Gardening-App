import { useState, useEffect } from 'react';
import { useUnits } from './UnitsContext';
import { formatLength } from './units';
import Logo from './Logo';

// Feature 42 — shared / public garden page.
//
// A standalone, read-only view rendered when the app is opened with ?share=<id>.
// Anyone with the link sees the plan, beds, and what's growing — no editing, no
// nav, none of the owner's private data (budgets, soil tests, journal notes).
// Collaboration (multiple editors on one garden) waits on Phase 8 accounts.

const API = 'http://localhost:3001';

function fmtDate(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
}

export default function SharedGardenView({ gardenId }) {
  const { system } = useUnits();
  const [garden, setGarden] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch(`${API}/api/share/${gardenId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('This garden could not be found.'))))
      .then(setGarden)
      .catch((e) => setError(e.message));
  }, [gardenId]);

  if (error) {
    return (
      <div className="share-page">
        <div className="share-card glass"><p>{error}</p>
          <a className="share-cta" href={window.location.pathname}>Open Garden Planner</a>
        </div>
      </div>
    );
  }
  if (!garden) return <div className="share-page"><p className="share-loading">Loading the garden…</p></div>;

  const s = garden.season;
  return (
    <div className="share-page">
      <header className="share-head">
        <Logo />
        <span className="share-badge">Shared garden · read-only</span>
      </header>

      <div className="share-card glass">
        <h1>{garden.name}</h1>
        <p className="share-meta">
          {[garden.context, garden.locationName, garden.zone && `Zone ${garden.zone}`].filter(Boolean).join(' · ')}
        </p>
        {s && (
          <p className="share-season">
            {s.year} season{s.lastSpringFrost && ` · last frost ${fmtDate(s.lastSpringFrost)}`}
            {s.firstFallFrost && ` · first fall frost ${fmtDate(s.firstFallFrost)}`}
            {s.plantings?.length ? ` · ${s.plantings.length} crops planned` : ''}
          </p>
        )}
      </div>

      {garden.beds?.length > 0 && (
        <div className="share-card glass">
          <h2>Beds</h2>
          <div className="share-beds">
            {garden.beds.map((b, i) => (
              <div key={i} className="share-bed">
                <div className="share-bed-head">
                  <strong>{b.name}</strong>
                  <span>{b.type} · {b.sun} sun · {formatLength(b.widthCm, system)} × {formatLength(b.lengthCm, system)}</span>
                </div>
                {b.plants.length > 0 ? (
                  <div className="share-chips">
                    {b.plants.map((p, j) => (
                      <span key={j} className="share-chip">{p.name}{p.quantity > 1 ? ` ×${p.quantity}` : ''}</span>
                    ))}
                  </div>
                ) : <span className="share-empty">No plants placed yet.</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {s?.plantings?.length > 0 && (
        <div className="share-card glass">
          <h2>What's growing</h2>
          <div className="share-chips">
            {s.plantings.map((p, i) => <span key={i} className="share-chip">{p.name}</span>)}
          </div>
        </div>
      )}

      <footer className="share-foot">
        <a className="share-cta" href={window.location.pathname}>Plan your own garden →</a>
        <span>Made with Garden Planner</span>
      </footer>
    </div>
  );
}
