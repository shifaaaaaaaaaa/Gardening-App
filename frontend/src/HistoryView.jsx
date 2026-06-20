import { useState, useEffect } from 'react';

const API = 'http://localhost:3001';

// Categories the journal entry types fall into (kept here so the
// history view can roll up entries without having to import the
// full ENTRY_TYPES table from JournalView).
const TYPE_CATEGORY = {
  harvest: 'Harvest',
  'seed-saved': 'Harvest',
  spray: 'Care',
  fertilize: 'Care',
  water: 'Care',
  prune: 'Care',
  trellis: 'Care',
  mulch: 'Care',
  pest: 'Problem',
  disease: 'Problem',
  wildlife: 'Problem',
  loss: 'Problem',
  weather: 'Climate',
  soil: 'Climate',
  'ph-reading': 'Climate',
  'frost-protection': 'Climate',
  'row-cover': 'Climate',
  germinate: 'Milestone',
  transplant: 'Milestone',
  repot: 'Milestone',
  'harden-off': 'Milestone',
  bloom: 'Milestone',
  note: 'Note',
};

// Best-effort extraction of a number from a free-form amount string.
// Returns null if no number is found. Used for the "total harvested"
// roll-up; we only treat the leading number as data, so "2 kg" → 2,
// "about 12 fruits" → 12, "neem oil" → null.
function leadingNumber(text) {
  if (!text) return null;
  const match = String(text).match(/(-?\d+(?:[.,]\d+)?)/);
  if (!match) return null;
  return parseFloat(match[1].replace(',', '.'));
}

// Year of an ISO date string (or null for unparseable input).
function isoYear(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isFinite(d.getTime()) ? d.getFullYear() : null;
}

function pluralize(n, singular, plural) {
  return `${n} ${n === 1 ? singular : plural || singular + 's'}`;
}

// Crunch one garden's data into a per-season summary. Journal entries
// don't belong to a season directly, so we bucket them by the entry's
// year and match against the season's year.
function summarizeGarden(garden) {
  // Index journal entries by year so the per-season loop below is fast.
  const journalByYear = new Map();
  for (const e of garden.journal || []) {
    const y = isoYear(e.date);
    if (y == null) continue;
    if (!journalByYear.has(y)) journalByYear.set(y, []);
    journalByYear.get(y).push(e);
  }

  return garden.seasons.map((season) => {
    const journal = journalByYear.get(season.year) || [];

    // Plantings + variety/method rollups.
    const plantings = season.plantings || [];
    const taskCount = plantings.reduce((a, p) => a + (p.tasks?.length || 0), 0);
    const tasksDone = plantings.reduce(
      (a, p) => a + (p.tasks?.filter((t) => t.done).length || 0),
      0
    );

    // Journal rollups.
    const byCategory = {};
    const harvests = [];
    const issues = [];
    for (const e of journal) {
      const cat = TYPE_CATEGORY[e.type] || 'Other';
      byCategory[cat] = (byCategory[cat] || 0) + 1;
      if (e.type === 'harvest') harvests.push(e);
      if (cat === 'Problem') issues.push(e);
    }

    // Top crops by harvest count.
    const harvestsByPlant = {};
    for (const h of harvests) {
      const name = h.plant?.name || '— unspecified —';
      if (!harvestsByPlant[name]) {
        harvestsByPlant[name] = { count: 0, totalAmount: 0, anyUnit: '' };
      }
      harvestsByPlant[name].count += 1;
      const num = leadingNumber(h.amount);
      if (num != null) {
        harvestsByPlant[name].totalAmount += num;
        // Remember the first unit-ish suffix we saw, just for display.
        if (!harvestsByPlant[name].anyUnit && h.amount) {
          const tail = String(h.amount).replace(/^-?\d+(?:[.,]\d+)?\s*/, '').trim();
          if (tail) harvestsByPlant[name].anyUnit = tail.split(/\s+/)[0];
        }
      }
    }
    const topCrops = Object.entries(harvestsByPlant)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5);

    return {
      season,
      plantings,
      taskCount,
      tasksDone,
      journal,
      byCategory,
      harvests,
      issues,
      topCrops,
    };
  });
}

function CategoryBadge({ label, count }) {
  return (
    <span
      style={{
        display: 'inline-block',
        background: 'color-mix(in oklab, var(--green) 14%, var(--glass-bg-2))',
        color: 'var(--green-bright)',
        borderRadius: 10,
        padding: '1px 8px',
        marginRight: 6,
        fontSize: 11,
      }}
    >
      {label}: <strong>{count}</strong>
    </span>
  );
}

function HistoryView() {
  const [gardens, setGardens] = useState([]);
  const [loading, setLoading] = useState(true);
  // Filter to a single garden, or "all" for cross-garden view.
  const [selectedGardenId, setSelectedGardenId] = useState('all');
  // Which season's detail is expanded — we collapse by default so the
  // page stays scannable.
  const [openSeasonId, setOpenSeasonId] = useState(null);

  useEffect(() => {
    fetch(`${API}/api/gardens`)
      .then((r) => r.json())
      .then((data) => {
        setGardens(data);
        setLoading(false);
      });
  }, []);

  if (loading) return <p>Loading the history…</p>;
  if (gardens.length === 0) {
    return <p>No gardens yet — create one in My Gardens to start building history.</p>;
  }

  // Filter to the chosen garden (or keep all).
  const shown =
    selectedGardenId === 'all'
      ? gardens
      : gardens.filter((g) => g.id === selectedGardenId);

  // Per-garden summary, flattened into a single list of season rows
  // (each row carries its garden reference for display).
  const allRows = [];
  for (const garden of shown) {
    for (const row of summarizeGarden(garden)) {
      allRows.push({ ...row, garden });
    }
  }
  // Sort newest first.
  allRows.sort((a, b) => b.season.year - a.season.year);

  // Overall totals across whatever's shown.
  const totals = allRows.reduce(
    (acc, r) => {
      acc.plantings += r.plantings.length;
      acc.harvests += r.harvests.length;
      acc.issues += r.issues.length;
      acc.tasks += r.taskCount;
      acc.tasksDone += r.tasksDone;
      return acc;
    },
    { plantings: 0, harvests: 0, issues: 0, tasks: 0, tasksDone: 0 }
  );

  return (
    <div>
      <h2>Season history</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: -6 }}>
        A year-by-year roll-up of what you planted, what you logged, and what was
        harvested. Lessons live in the details — click a season to expand.
      </p>

      <div style={{ margin: '8px 0 16px' }}>
        <label>
          Garden:{' '}
          <select
            value={selectedGardenId}
            onChange={(e) => setSelectedGardenId(e.target.value)}
          >
            <option value="all">All gardens</option>
            {gardens.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Headline numbers across the visible scope. */}
      <div
        style={{
          display: 'flex',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 14,
          padding: '10px 12px',
          background: 'var(--glass-bg-2)',
          borderRadius: 8,
        }}
      >
        <div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{allRows.length}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>SEASONS</div>
        </div>
        <div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{totals.plantings}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>PLANTINGS</div>
        </div>
        <div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{totals.harvests}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>HARVESTS LOGGED</div>
        </div>
        <div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{totals.issues}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>ISSUES LOGGED</div>
        </div>
        <div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>
            {totals.tasks ? Math.round((totals.tasksDone / totals.tasks) * 100) : 0}%
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>TASKS DONE</div>
        </div>
      </div>

      {allRows.length === 0 ? (
        <p>No seasons in this garden yet. Add a season in My Gardens.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {allRows.map((row) => {
            const isOpen = openSeasonId === row.season.id;
            return (
              <li
                key={row.season.id}
                style={{
                  border: '1px solid var(--glass-brd)',
                  borderRadius: 8,
                  marginBottom: 10,
                  background: 'var(--glass-bg-2)',
                }}
              >
                {/* Header row — click to expand. */}
                <div
                  onClick={() => setOpenSeasonId(isOpen ? null : row.season.id)}
                  style={{
                    padding: '10px 14px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--green-bright)' }}>
                    {row.season.year}
                  </div>
                  <div style={{ flex: 1, minWidth: 140 }}>
                    <div style={{ fontWeight: 600 }}>{row.garden.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {row.season.lastSpringFrost && row.season.firstFallFrost
                        ? `Frost dates: ${row.season.lastSpringFrost} → ${row.season.firstFallFrost}`
                        : 'No frost dates set'}
                      {row.season.budgetMin || row.season.budgetMax
                        ? ` · Budget: $${row.season.budgetMin ?? '?'}–$${row.season.budgetMax ?? '?'}`
                        : ''}
                    </div>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    {pluralize(row.plantings.length, 'planting')} ·{' '}
                    {pluralize(row.harvests.length, 'harvest', 'harvests')} ·{' '}
                    {pluralize(row.issues.length, 'issue')}
                  </div>
                  <div style={{ fontSize: 16, color: 'var(--text-faint)', marginLeft: 4 }}>
                    {isOpen ? '▾' : '▸'}
                  </div>
                </div>

                {/* Expanded detail. */}
                {isOpen && (
                  <div
                    style={{
                      padding: '0 14px 14px',
                      borderTop: '1px solid var(--glass-brd)',
                      marginTop: 2,
                    }}
                  >
                    {/* Journal rollup by category. */}
                    <div style={{ margin: '10px 0 4px' }}>
                      <strong style={{ fontSize: 13 }}>Journal by category:</strong>{' '}
                      {Object.keys(row.byCategory).length === 0 ? (
                        <span style={{ color: 'var(--text-faint)', fontSize: 13 }}>none logged yet</span>
                      ) : (
                        Object.entries(row.byCategory)
                          .sort((a, b) => b[1] - a[1])
                          .map(([cat, n]) => (
                            <CategoryBadge key={cat} label={cat} count={n} />
                          ))
                      )}
                    </div>

                    {/* Top crops by harvest count. */}
                    <div style={{ margin: '12px 0 4px' }}>
                      <strong style={{ fontSize: 13 }}>Top crops by harvest:</strong>
                      {row.topCrops.length === 0 ? (
                        <span style={{ color: 'var(--text-faint)', fontSize: 13 }}>
                          {' '}
                          no harvests logged this season
                        </span>
                      ) : (
                        <ul style={{ margin: '4px 0 0 18px', fontSize: 13 }}>
                          {row.topCrops.map(([name, data]) => (
                            <li key={name}>
                              {name} — {pluralize(data.count, 'harvest', 'harvests')}
                              {data.totalAmount > 0
                                ? ` · total ~${data.totalAmount}${
                                    data.anyUnit ? ' ' + data.anyUnit : ''
                                  }`
                                : ''}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Plantings list — what was planned this season. */}
                    <div style={{ margin: '12px 0 4px' }}>
                      <strong style={{ fontSize: 13 }}>Plantings:</strong>
                      {row.plantings.length === 0 ? (
                        <span style={{ color: 'var(--text-faint)', fontSize: 13 }}> none</span>
                      ) : (
                        <ul style={{ margin: '4px 0 0 18px', fontSize: 13 }}>
                          {row.plantings.map((p) => (
                            <li key={p.id}>
                              {p.plant?.name || p.plantId}
                              {p.variety ? ` (${p.variety.name})` : ''}
                              {p.method ? ` · ${p.method}` : ''}
                              {p.tasks?.length
                                ? ` · ${p.tasks.filter((t) => t.done).length}/${p.tasks.length} tasks done`
                                : ''}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Issues encountered — pests, diseases, losses, wildlife. */}
                    {row.issues.length > 0 && (
                      <div style={{ margin: '12px 0 4px' }}>
                        <strong style={{ fontSize: 13 }}>Issues encountered:</strong>
                        <ul style={{ margin: '4px 0 0 18px', fontSize: 13 }}>
                          {row.issues.slice(0, 10).map((e) => (
                            <li key={e.id}>
                              {TYPE_CATEGORY[e.type] || e.type}
                              {e.plant ? ` · ${e.plant.name}` : ''}
                              {e.amount ? ` · ${e.amount}` : ''}
                              {e.notes ? ` — ${e.notes}` : ''}
                            </li>
                          ))}
                          {row.issues.length > 10 && (
                            <li style={{ color: 'var(--text-faint)' }}>
                              … and {row.issues.length - 10} more in the journal
                            </li>
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default HistoryView;
