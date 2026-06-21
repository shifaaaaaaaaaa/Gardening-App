import { useState, useEffect } from 'react';

// Feature 43 — expanded climate models & hemispheres.
//
// A reference for the world's main zone systems (USDA, Canada NRCan, RHS UK,
// Australian, AHS heat) plus a temperature converter: enter your average winter
// low and see the USDA zone and RHS rating it implies. The app's schedule engine
// is anchored on the season's frost dates, so it already works in any hemisphere
// — detecting a Southern-Hemisphere address flips the default frost dates so the
// growing season correctly spans the new year.

const API = 'http://localhost:3001';

export default function ClimateView() {
  const [systems, setSystems] = useState([]);
  const [minC, setMinC] = useState('-18');
  const [result, setResult] = useState(null);

  useEffect(() => {
    fetch(`${API}/api/climate-systems`).then((r) => r.json())
      .then((d) => setSystems(d.systems || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (minC === '' || Number.isNaN(Number(minC))) { setResult(null); return; }
    const id = setTimeout(() => {
      fetch(`${API}/api/climate-systems?minC=${encodeURIComponent(minC)}`)
        .then((r) => r.json())
        .then((d) => setResult({ usda: d.usda, rhs: d.rhs }))
        .catch(() => {});
    }, 250);
    return () => clearTimeout(id);
  }, [minC]);

  return (
    <div className="view-surface">
      <h1>Climate &amp; zones</h1>
      <p className="clim-lead">
        Hardiness zones rate winter cold, not frost timing — which you set per season. This app is
        anchored on those frost dates, so it works in any system and either hemisphere. Gardening south
        of the equator? Detecting your address flips the season into Oct–Apr automatically.
      </p>

      <section className="glass clim-conv">
        <h2>Quick converter</h2>
        <p className="clim-conv-row">
          My average winter low is about{' '}
          <input type="number" value={minC} onChange={(e) => setMinC(e.target.value)} />{' '}°C.
        </p>
        {result && (
          <div className="clim-conv-out">
            <span className="clim-pill">USDA zone {result.usda}</span>
            {result.rhs && <span className="clim-pill rhs">RHS {result.rhs.rating} · {result.rhs.label}</span>}
          </div>
        )}
        <p className="clim-conv-note">RHS ratings are temperature-defined, so this conversion is exact; Canadian and Australian zones use different models and only line up approximately.</p>
      </section>

      <ul className="clim-grid">
        {systems.map((s) => (
          <li key={s.id} className="clim-card glass">
            <div className="clim-card-head">
              <strong>{s.name}</strong>
              <span className="clim-region">{s.region}</span>
            </div>
            <div className="clim-range">{s.range}</div>
            <p className="clim-basis"><span>Basis:</span> {s.basis}</p>
            <p className="clim-note">{s.note}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
