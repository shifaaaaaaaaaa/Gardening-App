import { useState, useEffect } from 'react';

// Feature 34 — in-app seed & supply sourcing.
//
// A curated directory of independent, GMO-free seed houses — Safe Seed Pledge
// signatories and organic / heirloom / open-pollinated growers — deliberately
// NOT Amazon or mass-market chains, matching this app's sustainability-first
// audience. Filter by region and by what you're buying; the shopping list from
// the budget step hands off here. (Affiliate links are added where a vendor
// offers them; none are fabricated.)

const API = 'http://localhost:3001';
const SPECIALTIES = [
  ['all', 'Everything'],
  ['seeds', 'Seeds'],
  ['tools', 'Tools'],
  ['supplies', 'Supplies'],
  ['cover crops', 'Cover crops'],
];

export default function SourcesView() {
  const [suppliers, setSuppliers] = useState([]);
  const [region, setRegion] = useState('all');
  const [specialty, setSpecialty] = useState('all');

  useEffect(() => {
    fetch(`${API}/api/suppliers`).then((r) => r.json()).then(setSuppliers).catch(() => {});
  }, []);

  const visible = suppliers.filter((s) =>
    (region === 'all' || s.region === region) &&
    (specialty === 'all' || s.specialties?.includes(specialty))
  );

  return (
    <div className="view-surface">
      <h1>Seed sources</h1>
      <p className="src-lead">
        Independent, GMO-free seed houses — Safe Seed Pledge signatories and organic, heirloom, and
        open-pollinated growers, chosen by region and ethos. Deliberately <strong>not</strong> Amazon or
        mass-market chains. Your shopping list from the budget step can be filled from any of these.
      </p>

      <div className="src-filters">
        <div className="src-seg" role="group" aria-label="Region">
          {[['all', 'All regions'], ['Canada', 'Canada'], ['USA', 'USA']].map(([k, label]) => (
            <button key={k} className={region === k ? 'on' : ''} onClick={() => setRegion(k)}>{label}</button>
          ))}
        </div>
        <select className="src-select" value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
          {SPECIALTIES.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
      </div>

      <ul className="src-grid">
        {visible.map((s) => (
          <li key={s.id} className="src-card glass">
            <div className="src-card-head">
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="src-name">{s.name}</a>
              <span className="src-region">{s.region}</span>
            </div>
            <p className="src-note">{s.note}</p>
            <div className="src-tags">
              {s.tags.map((t) => (
                <span key={t} className={`src-tag${/safe seed pledge/i.test(t) ? ' pledge' : ''}${/organic/i.test(t) ? ' organic' : ''}`}>{t}</span>
              ))}
            </div>
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="src-visit">Visit shop →</a>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p className="src-empty">No suppliers match that filter yet.</p>}

      <p className="src-foot">
        Suggest an independent, GMO-free seed house we’re missing — the directory lives in
        <code> backend/data/seed-suppliers.json</code> and is meant to grow.
      </p>
    </div>
  );
}
