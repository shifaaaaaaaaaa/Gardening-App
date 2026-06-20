import { useState, useEffect } from 'react';

const API = 'http://localhost:3001';

const SEVERITY_COLORS = {
  low: 'var(--green)',
  medium: 'var(--gold)',
  high: 'var(--terracotta)',
};

function ReferenceView() {
  const [entries, setEntries] = useState([]);
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [kindFilter, setKindFilter] = useState('all'); // all | pest | disease
  const [hostFilter, setHostFilter] = useState(''); // plant id or '' for any
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null); // an entry object

  // Pull the catalog once for the "filter by host plant" dropdown and so
  // the detail view can show pretty host names.
  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/pest-diseases`).then((r) => r.json()),
      fetch(`${API}/api/plants`).then((r) => r.json()),
    ]).then(([pdData, plantData]) => {
      setEntries(pdData);
      setPlants(plantData);
      setLoading(false);
    });
  }, []);

  if (loading) return <p>Loading the reference catalog…</p>;

  // Apply the three filters: kind, host plant, and text search.
  const q = search.trim().toLowerCase();
  const visible = entries.filter((e) => {
    if (kindFilter !== 'all' && e.kind !== kindFilter) return false;
    if (hostFilter && !e.hosts.some((h) => h.id === hostFilter)) return false;
    if (
      q &&
      !e.name.toLowerCase().includes(q) &&
      !(e.scientificName || '').toLowerCase().includes(q) &&
      !e.symptoms.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  // ----- Detail view -----
  if (selected) {
    return (
      <div>
        <button onClick={() => setSelected(null)}>← Back to the reference list</button>
        <h2 style={{ marginBottom: 0 }}>{selected.name}</h2>
        <p style={{ marginTop: 4, color: 'var(--text-muted)' }}>
          {selected.kind === 'pest' ? 'Pest' : 'Disease'}
          {selected.scientificName ? ` · ${selected.scientificName}` : ''} · severity:{' '}
          <span
            style={{
              color: SEVERITY_COLORS[selected.severity] || 'var(--text-muted)',
              fontWeight: 600,
              textTransform: 'capitalize',
            }}
          >
            {selected.severity}
          </span>
        </p>

        <h3>Symptoms</h3>
        <p>{selected.symptoms}</p>

        <h3>Organic treatment</h3>
        <p>{selected.organicTreatment}</p>

        <h3>Prevention</h3>
        <p>{selected.prevention}</p>

        {selected.hosts.length > 0 && (
          <>
            <h3>Common hosts</h3>
            <ul>
              {selected.hosts.map((h) => (
                <li key={h.id}>{h.name}</li>
              ))}
            </ul>
          </>
        )}

        {selected.sources && selected.sources.length > 0 && (
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 16 }}>
            Sources:{' '}
            {selected.sources.map((src, i) => (
              <span key={src.url}>
                {i > 0 && '; '}
                <a href={src.url} target="_blank" rel="noopener noreferrer">
                  {src.name}
                </a>
              </span>
            ))}
          </p>
        )}
      </div>
    );
  }

  // ----- List view -----
  return (
    <div>
      <h2>Pest & disease reference</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: -6 }}>
        {entries.length} entries curated from extension-service publications. Filter by what
        kind of problem it is, by host plant, or search the text.
      </p>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', margin: '12px 0' }}>
        <label>
          Kind:{' '}
          <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}>
            <option value="all">All entries</option>
            <option value="pest">Pests only</option>
            <option value="disease">Diseases only</option>
          </select>
        </label>
        <label>
          Host plant:{' '}
          <select value={hostFilter} onChange={(e) => setHostFilter(e.target.value)}>
            <option value="">— any plant —</option>
            {plants.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Search:{' '}
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="symptom, name…"
            size={20}
          />
        </label>
      </div>

      {visible.length === 0 ? (
        <p>No entries match these filters.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {visible.map((e) => (
            <li
              key={e.id}
              style={{
                padding: '10px 12px',
                marginBottom: 8,
                border: '1px solid var(--glass-brd)',
                borderRadius: 8,
                background: 'var(--glass-bg-2)',
                cursor: 'pointer',
              }}
              onClick={() => setSelected(e)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <strong>{e.name}</strong>
                <span
                  style={{
                    fontSize: 11,
                    color: SEVERITY_COLORS[e.severity] || 'var(--text-muted)',
                    textTransform: 'uppercase',
                    fontWeight: 600,
                    letterSpacing: 0.5,
                  }}
                >
                  {e.kind} · {e.severity}
                </span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                {e.scientificName && <em>{e.scientificName} · </em>}
                {e.hosts.slice(0, 5).map((h) => h.name).join(', ')}
                {e.hosts.length > 5 ? '…' : ''}
              </div>
              <div style={{ fontSize: 13, marginTop: 4, color: 'var(--text)' }}>
                {e.symptoms.length > 140 ? e.symptoms.slice(0, 140) + '…' : e.symptoms}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ReferenceView;
