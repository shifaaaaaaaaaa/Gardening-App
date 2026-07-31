import { lazy, Suspense, useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import './App.css';
import NotificationBell from './NotificationBell';
import ShaderBackground from './ShaderBackground';
import FloatingParticles from './FloatingParticles';
import Gardenscape from './Gardenscape';
import Logo from './Logo';
import { useUnits } from './UnitsContext';
import { useTheme } from './ThemeContext';
import { formatLengthRange } from './units';
import { growToEat, formatWeight } from './yieldHelpers';
import { recommendVarieties, FIT_LABEL } from './varietyHelpers';
import API from './api';
import { useAuth } from './AuthContext';

const GardensView = lazy(() => import('./GardensView'));
const CalendarView = lazy(() => import('./CalendarView'));
const BedDesigner = lazy(() => import('./BedDesigner'));
const TasksView = lazy(() => import('./TasksView'));
const JournalView = lazy(() => import('./JournalView'));
const HistoryView = lazy(() => import('./HistoryView'));
const ToolsView = lazy(() => import('./ToolsView'));
const ReferenceView = lazy(() => import('./ReferenceView'));
const WeatherView = lazy(() => import('./WeatherView'));
const AssistantView = lazy(() => import('./AssistantView'));
const TodayView = lazy(() => import('./TodayView'));
const SeedStartingView = lazy(() => import('./SeedStartingView'));
const SourcesView = lazy(() => import('./SourcesView'));
const ClimateView = lazy(() => import('./ClimateView'));
const BackupView = lazy(() => import('./BackupView'));
const Onboarding = lazy(() => import('./Onboarding'));

// The most-used planning tabs stay on the top row; the rest live under "More".
const PRIMARY_TABS = [
  ['plants', 'Plants'],
  ['gardens', 'My Gardens'],
  ['calendar', 'Calendar'],
  ['designer', 'Designer'],
  ['tasks', 'Tasks'],
];
const MORE_TABS = [
  ['journal', 'Journal'],
  ['seedlings', 'Seedlings'],
  ['history', 'History'],
  ['tools', 'Tools'],
  ['reference', 'Reference'],
  ['weather', 'Weather'],
  ['climate', 'Climate'],
  ['sources', 'Seed sources'],
  ['backup', 'Backup'],
];

const THEME_LABEL = { auto: '◐ Auto', light: '☀ Light', dark: '☾ Dark' };

const CATEGORY_CHIPS = [
  ['all', 'All'],
  ['vegetable', 'Vegetables'],
  ['herb', 'Herbs'],
  ['flower', 'Flowers'],
  ['native', 'Natives'],
  ['pollinator', 'Pollinator ★'],
];

// Per-plant icon for the catalog cards. We match the plant's NAME first (so a
// carrot shows 🥕 and a sunflower 🌻), then fall back to its type, then category.
// Order matters: more specific patterns come before broader ones.
const NAME_EMOJI = [
  [/sweet ?potato|\byam\b/, '🍠'], [/potato|spud/, '🥔'],
  [/tomato/, '🍅'], [/carrot/, '🥕'],
  [/garlic/, '🧄'], [/onion|shallot|leek|scallion/, '🧅'], [/\bchive/, '🌿'],
  [/chil|chile|chilli|jalap|cayenne|habanero|serrano|hot pepper/, '🌶️'], [/pepper|capsicum/, '🫑'],
  [/corn|maize/, '🌽'],
  [/broccoli|cauliflower|romanesco/, '🥦'],
  [/cabbage|kale|collard|bok ?choy|chard|spinach|arugula|mustard|endive|radicchio/, '🥬'], [/lettuce/, '🥬'],
  [/zucchini|courgette/, '🥒'], [/cucumber|gherkin/, '🥒'],
  [/eggplant|aubergine/, '🍆'],
  [/pumpkin/, '🎃'], [/squash|gourd|marrow/, '🎃'],
  [/\bpeas?\b|snap pea|snow pea/, '🫛'], [/bean|lentil|chickpea|soy/, '🫘'],
  [/mushroom|shiitake|oyster/, '🍄'],
  [/strawberr/, '🍓'], [/blueberr/, '🫐'], [/grape/, '🍇'],
  [/watermelon/, '🍉'], [/melon|cantaloupe|honeydew/, '🍈'],
  [/lemon/, '🍋'], [/lime/, '🍋'], [/orange|mandarin|citrus|tangerine/, '🍊'],
  [/apple/, '🍎'], [/pear/, '🍐'], [/peach|nectarine|apricot/, '🍑'], [/cherry/, '🍒'],
  [/olive/, '🫒'], [/avocado/, '🥑'], [/ginger|turmeric/, '🫚'], [/peanut/, '🥜'], [/coconut/, '🥥'],
  [/sunflower/, '🌻'], [/\brose\b|rose /, '🌹'], [/tulip/, '🌷'], [/daffodil|narcissus|hyacinth|crocus|allium/, '🌷'],
  [/daisy|chamomile|aster|cosmos|zinnia|coneflower|echinacea|marigold|calendula|chrysanth/, '🌼'],
  [/hibiscus|peony|dahlia|poppy|geranium|petunia/, '🌺'], [/lavender|salvia|delphinium|foxglove|lupine/, '🪻'],
  [/lotus|water ?lily/, '🪷'], [/orchid/, '🌸'], [/cactus|succulent|aloe|agave/, '🌵'],
  [/fern|hosta/, '🌿'],
  [/basil|mint|oregano|thyme|rosemary|sage|parsley|cilantro|coriander|\bdill\b|tarragon|fennel|marjoram|lemongrass|stevia|catnip/, '🌿'],
  [/wheat|barley|\boat|\brye\b|sorghum|millet|grain|grass|bamboo|reed/, '🌾'], [/clover/, '🍀'],
];
const TYPE_EMOJI = {
  leafy: '🥬', root: '🥕', allium: '🧅', legume: '🫛', brassica: '🥦',
  fruiting: '🍅', grass: '🌾', fern: '🌿', bulb: '🌷', vine: '🍇',
};
function emojiFor(p) {
  const n = (p.name || '').toLowerCase();
  for (const [re, e] of NAME_EMOJI) if (re.test(n)) return e;
  if (p.category === 'herb') return '🌿';
  if (p.category === 'flower') return TYPE_EMOJI[p.type] || '🌸';
  return TYPE_EMOJI[p.type] || '🥗';
}

function App() {
  const [view, setView] = useState('today');
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [moreOpen, setMoreOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  // "Grow what you eat" calculator inputs (feature 36).
  const [eatServings, setEatServings] = useState(3);
  const [eatWeeks, setEatWeeks] = useState(12);
  // Feature 38 — variety recommender. Frost-free window the ranking is judged
  // against; prefilled from the gardener's latest season when one exists.
  const [frostFreeDays, setFrostFreeDays] = useState(150);
  const [resistLegend, setResistLegend] = useState({});
  // Feature 26 — gardens list (for "add saved seed to inventory") + saved state.
  const [gardens, setGardens] = useState([]);
  const [savedSeedFor, setSavedSeedFor] = useState(null);
  // First-run onboarding: activated once when we learn there are no gardens
  // (and it wasn't skipped before). Stays active through its own steps — including
  // the success screen after a garden is created — until explicitly dismissed.
  const [onboardingActive, setOnboardingActive] = useState(false);
  const { system, toggle } = useUnits();
  const { mode, cycle } = useTheme();
  const { user, signOut } = useAuth();

  function navigate(key) {
    setView(key);
    setMoreOpen(false);
  }

  useEffect(() => {
    fetch(`${API}/api/plants`)
      .then((r) => r.json())
      .then((data) => {
        setPlants(data);
        setLoading(false);
      });
  }, []);

  // Wishlists are account data now, so stars follow the gardener across
  // devices. Import the old browser-only list once, then remove that copy.
  useEffect(() => {
    let active = true;
    async function loadWishlist() {
      let legacy = [];
      try {
        const parsed = JSON.parse(localStorage.getItem('wishlist') || '[]');
        if (Array.isArray(parsed)) legacy = parsed.filter((id) => typeof id === 'string');
      } catch { /* ignore malformed legacy browser data */ }

      try {
        const response = await fetch(`${API}/api/wishlist`);
        if (!response.ok) throw new Error('Could not load wishlist');
        const remote = await response.json();
        const merged = [...new Set([...remote, ...legacy])];
        if (active) setWishlist(merged);

        const missing = legacy.filter((id) => !remote.includes(id));
        const imports = await Promise.all(
          missing.map((id) => fetch(`${API}/api/wishlist/${id}`, { method: 'POST' })),
        );
        if (imports.some((response) => !response.ok)) {
          throw new Error('Could not import the browser wishlist');
        }
        localStorage.removeItem('wishlist');
      } catch {
        if (active) setWishlist(legacy);
      }
    }
    loadWishlist();
    return () => { active = false; };
  }, []);

  // Feature 38 — load the resistance legend, and prefill the season length from
  // the gardener's most recent season (frost-free days between its frost dates).
  useEffect(() => {
    fetch(`${API}/api/variety-resistance-legend`)
      .then((r) => r.json())
      .then(setResistLegend)
      .catch(() => {});
    loadGardens();
  }, []);

  function loadGardens() {
    return fetch(`${API}/api/gardens`)
      .then((r) => r.json())
      .then((gardens) => {
        setGardens(gardens || []);
        // Activate onboarding only the first time we find an empty account.
        if ((gardens || []).length === 0 && localStorage.getItem('onboardingSkipped') !== '1') {
          setOnboardingActive(true);
        }
        const seasons = (gardens || []).flatMap((g) => g.seasons || []);
        const dated = seasons
          .filter((s) => s.lastSpringFrost && s.firstFallFrost)
          .map((s) => Math.round((new Date(s.firstFallFrost) - new Date(s.lastSpringFrost)) / 86400000))
          .filter((d) => d > 30 && d < 365);
        if (dated.length) setFrostFreeDays(Math.max(...dated));
      })
      .catch(() => setGardens([]));
  }

  function dismissOnboarding() {
    localStorage.setItem('onboardingSkipped', '1');
    setOnboardingActive(false);
  }

  function openPlant(id) {
    fetch(`${API}/api/plants/${id}`)
      .then((r) => r.json())
      .then((data) => setSelected(data));
  }

  async function toggleWishlist(id) {
    const removing = wishlist.includes(id);
    setWishlist((current) => removing
      ? current.filter((plantId) => plantId !== id)
      : [...current, id]);
    try {
      const response = await fetch(`${API}/api/wishlist/${id}`, {
        method: removing ? 'DELETE' : 'POST',
      });
      if (!response.ok) throw new Error('Could not update wishlist');
    } catch {
      setWishlist((current) => removing
        ? [...new Set([...current, id])]
        : current.filter((plantId) => plantId !== id));
    }
  }

  // Feature 26 — record seed saved from this crop into a garden's seed inventory.
  function saveSeedToInventory(plant, gardenId) {
    if (!gardenId) return;
    fetch(`${API}/api/gardens/${gardenId}/seeds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plantId: plant.id, packets: 1, notes: 'Saved seed' }),
    }).then((r) => { if (r.ok) { setSavedSeedFor(plant.id); setTimeout(() => setSavedSeedFor(null), 2500); } });
  }

  // The navigation bar appears on every screen.
  const inMore = MORE_TABS.some(([k]) => k === view);
  const nav = (
    <nav>
      <Logo onClick={() => { setView('today'); setSelected(null); setMoreOpen(false); }} />
      {PRIMARY_TABS.map(([key, label]) => (
        <button key={key} onClick={() => navigate(key)} disabled={view === key}>
          {label}
        </button>
      ))}
      <div className="more-wrap">
        <button
          className={`nav-more${inMore ? ' active' : ''}`}
          onClick={() => setMoreOpen((o) => !o)}
          aria-haspopup="true"
          aria-expanded={moreOpen}
        >
          More ▾
        </button>
        {moreOpen && (
          <div className="more-menu glass">
            {MORE_TABS.map(([key, label]) => (
              <button
                key={key}
                className={view === key ? 'active' : ''}
                onClick={() => navigate(key)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        className="nav-spacer nav-toggle"
        onClick={toggle}
        title="Switch measurement units"
      >
        {system === 'metric' ? 'cm · °C' : 'in · °F'}
      </button>
      <button className="nav-toggle" onClick={cycle} title="Switch theme (auto / light / dark)">
        {THEME_LABEL[mode]}
      </button>
      <button className="nav-toggle account-button" onClick={signOut} title={`Signed in as ${user?.email || 'gardener'}`}>
        Sign out
      </button>
      <NotificationBell />
      {moreOpen && <div className="more-backdrop" onClick={() => setMoreOpen(false)} />}
    </nav>
  );

  // ----- The Plants area (catalog / detail / wishlist) -----
  function renderPlants() {
    if (loading) return <p>Loading the catalog…</p>;

    if (selected) {
      const isWished = wishlist.includes(selected.id);
      const eat = growToEat(selected, Number(eatServings) || 0, Number(eatWeeks) || 0);
      return (
        <div className="view-surface">
          <button onClick={() => setSelected(null)}>← Back to the catalog</button>
          <h1>{selected.name}</h1>
          <button onClick={() => toggleWishlist(selected.id)}>
            {isWished ? '★ On your wishlist' : '☆ Add to wishlist'}
          </button>
          <p>{selected.category} · {selected.type} · {selected.frostTolerance}</p>
          <ul>
            <li>Sun: {selected.sun}</li>
            <li>Spacing: {formatLengthRange(selected.spacingCmMin, selected.spacingCmMax, system)}</li>
            {selected.daysToMaturityMin && (
              <li>Days to maturity: {selected.daysToMaturityMin}–{selected.daysToMaturityMax}</li>
            )}
            <li>Start method: {selected.startMethod}</li>
            <li>Family: {selected.family}</li>
            <li>Native to North America: {selected.native ? 'yes' : 'no'}</li>
            <li>Pollinator value: {selected.pollinatorValue}</li>
          </ul>
          <p>{selected.notes}</p>

          {/* Feature 36 — "grow what you eat" sizing for this crop. */}
          {eat && (
            <div className="grow-calc">
              <h3>How many should I grow?</h3>
              <p className="grow-calc-row">
                We eat{' '}
                <input
                  type="number" min="0"
                  value={eatServings}
                  onChange={(e) => setEatServings(e.target.value)}
                />{' '}
                servings a week, for{' '}
                <input
                  type="number" min="1"
                  value={eatWeeks}
                  onChange={(e) => setEatWeeks(e.target.value)}
                />{' '}
                weeks.
              </p>
              <p className="grow-calc-out">
                Grow about <strong>{eat.plants}</strong> {selected.name.toLowerCase()} plant{eat.plants === 1 ? '' : 's'}
                <span className="grow-calc-note">
                  {' '}— ≈ {formatWeight(eat.perPlantKg, system)} per plant, {formatWeight(eat.totalKg, system)} total for the season.
                </span>
              </p>
            </div>
          )}

          {/* Verified care tips from cooperative-extension publications. */}
          {selected.careTips && (
            <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--glass-bg-2)', border: '1px solid var(--glass-brd)', borderRadius: 8 }}>
              <h3 style={{ margin: '0 0 6px', fontSize: 14, textTransform: 'uppercase', color: 'var(--green-bright)', letterSpacing: 0.5 }}>
                Care tips
              </h3>
              <p style={{ margin: 0 }}>{selected.careTips}</p>
              {selected.careTipsSources && selected.careTipsSources.length > 0 && (
                <p style={{ marginTop: 8, marginBottom: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                  Sources:{' '}
                  {selected.careTipsSources.map((src, i) => (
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
          )}

          {/* Watch out for — pest/disease entries that host this plant. */}
          {selected.pestDiseases && selected.pestDiseases.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h3 style={{ marginBottom: 6 }}>Watch out for</h3>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {selected.pestDiseases.map((pd) => (
                  <li
                    key={pd.id}
                    style={{
                      padding: '6px 10px',
                      marginBottom: 6,
                      border: '1px solid var(--glass-brd)',
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  >
                    <strong>{pd.name}</strong>{' '}
                    <span style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase' }}>
                      {pd.kind} · {pd.severity}
                    </span>
                    <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
                      {pd.symptoms.length > 120 ? pd.symptoms.slice(0, 120) + '…' : pd.symptoms}
                    </div>
                  </li>
                ))}
              </ul>
              <p style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: -2 }}>
                Full symptoms, organic treatments, and prevention live in the Reference tab.
              </p>
            </div>
          )}

          <h2>Varieties</h2>
          {selected.varieties.length === 0 ? (
            <p>No varieties listed yet.</p>
          ) : (
            <>
              <p className="variety-rec-intro">
                Best for a{' '}
                <input
                  type="number" min="30" max="365"
                  className="variety-rec-input"
                  value={frostFreeDays}
                  onChange={(e) => setFrostFreeDays(Number(e.target.value) || 0)}
                />{' '}
                day frost-free season{' '}
                <span className="grow-calc-note">— ranked by season fit, speed, and bred-in resistance.</span>
              </p>
              <ul className="variety-rec-list">
                {recommendVarieties(selected, frostFreeDays).map((v, i) => (
                  <li key={v.id} className={`variety-rec${i === 0 ? ' variety-rec-top' : ''}`}>
                    <div className="variety-rec-head">
                      <strong>{v.name}</strong>
                      {i === 0 && <span className="variety-rec-badge">Top pick</span>}
                      <span className={`variety-fit fit-${v.fit}`}>{FIT_LABEL[v.fit]}</span>
                    </div>
                    <div className="variety-rec-meta">
                      {v.daysToMaturity ? `${v.daysToMaturity} days` : 'maturity n/a'}
                      {v.margin != null && v.fit !== 'too-long' && ` · ${v.margin}d to spare`}
                      {' · '}{v.traits}
                    </div>
                    {v.codes.length > 0 ? (
                      <div className="variety-resist">
                        {v.codes.map((c) => (
                          <span key={c} className="resist-chip" title={resistLegend[c] || c}>{c}</span>
                        ))}
                        <span className="variety-resist-note">{v.resistanceNote}</span>
                      </div>
                    ) : (
                      <div className="variety-resist-none">No bred-in disease resistance (typical of heirlooms).</div>
                    )}
                  </li>
                ))}
              </ul>
              {Object.keys(resistLegend).length > 0 && (
                <p className="variety-legend">
                  Resistance codes:{' '}
                  {Object.entries(resistLegend).map(([c, label], i) => (
                    <span key={c}>{i > 0 && ' · '}<strong>{c}</strong> {label}</span>
                  ))}
                </p>
              )}
            </>
          )}

          {/* Feature 26 — seed-saving guide for this crop. */}
          {selected.seedSaving && (
            <div className="seedsave glass">
              <div className="seedsave-head">
                <h2>Saving seed</h2>
                <span className={`seedsave-diff diff-${selected.seedSaving.difficulty}`}>{selected.seedSaving.difficulty}</span>
              </div>
              <ul className="seedsave-facts">
                <li><span>Pollination</span> {selected.seedSaving.pollination}</li>
                <li><span>Isolation</span> {selected.seedSaving.isolation}</li>
                <li><span>Seed viable</span> ~{selected.seedSaving.viabilityYears} year{selected.seedSaving.viabilityYears === 1 ? '' : 's'}</li>
              </ul>
              <p className="seedsave-true">{selected.seedSaving.comesTrue}</p>
              <p className="seedsave-how">{selected.seedSaving.how}</p>
              {gardens.length > 0 && (
                <div className="seedsave-add">
                  {savedSeedFor === selected.id ? (
                    <span className="seedsave-done">Added to your seed inventory.</span>
                  ) : (
                    <>
                      <span>Saved some? Add it to</span>
                      <select id="seedsave-garden" defaultValue={gardens[0].id}>
                        {gardens.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                      </select>
                      <button onClick={() => saveSeedToInventory(selected, document.getElementById('seedsave-garden').value)}>
                        Add saved seed
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    const q = query.trim().toLowerCase();
    const visiblePlants = plants.filter((p) => {
      if (showWishlistOnly && !wishlist.includes(p.id)) return false;
      if (category === 'native' && !p.native) return false;
      if (category === 'pollinator' && p.pollinatorValue !== 'high') return false;
      if (['vegetable', 'herb', 'flower'].includes(category) && p.category !== category) return false;
      if (q && !`${p.name} ${p.type} ${p.family || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return (
      <div>
        <div className="catalog-controls">
          <div className="search-wrap">
            <span className="ico">⌕</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search plants, families, types…"
              aria-label="Search the plant catalog"
            />
          </div>
          <div className="filter-row">
            {CATEGORY_CHIPS.map(([key, label]) => (
              <button
                key={key}
                className={`chip${category === key ? ' active' : ''}`}
                onClick={() => setCategory(key)}
              >
                {label}
              </button>
            ))}
            <button
              className={`chip${showWishlistOnly ? ' active' : ''}`}
              onClick={() => setShowWishlistOnly((v) => !v)}
            >
              ★ Saved
            </button>
          </div>
        </div>

        {visiblePlants.length === 0 ? (
          <div className="view-surface catalog-empty">
            {showWishlistOnly && wishlist.length === 0
              ? 'Your wishlist is empty. Tap ☆ on any plant to save it.'
              : 'No plants match those filters yet — try a different search or category.'}
          </div>
        ) : (
          <ul className="plant-grid">
            {visiblePlants.map((plant, i) => {
              const wished = wishlist.includes(plant.id);
              return (
                <li
                  key={plant.id}
                  className="plant-card"
                  style={{ animationDelay: `${Math.min(i * 12, 360)}ms` }}
                  role="button"
                  tabIndex={0}
                  onClick={() => openPlant(plant.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPlant(plant.id); } }}
                >
                  <button
                    className={`star-btn${wished ? ' on' : ''}`}
                    onClick={(e) => { e.stopPropagation(); toggleWishlist(plant.id); }}
                    title={wished ? 'Remove from wishlist' : 'Add to wishlist'}
                    aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
                  >
                    {wished ? '★' : '☆'}
                  </button>
                  <div className="emoji" aria-hidden="true">{emojiFor(plant)}</div>
                  <div>
                    <h3>{plant.name}</h3>
                    <div className="sub">{plant.category} · {plant.type}</div>
                  </div>
                  <div className="badges">
                    {plant.sun && <span className="badge">☀ {plant.sun}</span>}
                    {plant.daysToMaturityMin && (
                      <span className="badge">🌱 {plant.daysToMaturityMin}–{plant.daysToMaturityMax || plant.daysToMaturityMin}d</span>
                    )}
                    {plant.native && <span className="badge native">🍃 Native</span>}
                    {plant.pollinatorValue === 'high' && <span className="badge bee">🐝 Pollinator</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  function renderView() {
    switch (view) {
      case 'today':
        if (onboardingActive) {
          return (
            <Onboarding
              onNavigate={navigate}
              onSkip={dismissOnboarding}
              onDone={loadGardens}
            />
          );
        }
        return <TodayView onNavigate={navigate} />;
      case 'gardens':   return <GardensView />;
      case 'calendar':  return <CalendarView />;
      case 'designer':  return <BedDesigner />;
      case 'tasks':     return <TasksView />;
      case 'journal':   return <JournalView />;
      case 'seedlings': return <SeedStartingView />;
      case 'history':   return <HistoryView />;
      case 'tools':     return <ToolsView />;
      case 'reference': return <ReferenceView />;
      case 'weather':   return <WeatherView />;
      case 'sources':   return <SourcesView />;
      case 'climate':   return <ClimateView />;
      case 'backup':    return <BackupView />;
      default:          return renderPlants();
    }
  }

  // The detail view should animate too, so key on view + selected plant.
  const animKey = view === 'plants' ? `plants:${selected?.id || 'list'}` : view;

  return (
    <>
      <ShaderBackground />
      <div className="ambient" aria-hidden="true" />
      <Gardenscape />
      <FloatingParticles />
      {nav}
      <AnimatePresence mode="wait">
        <motion.main
          key={animKey}
          initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <Suspense fallback={<p className="view-surface">Loading…</p>}>
            {renderView()}
          </Suspense>
        </motion.main>
      </AnimatePresence>

      {/* Floating Assistant — a glowing leaf that pops open the AI assistant. */}
      <button
        className={`assistant-fab${assistantOpen ? ' open' : ''}`}
        onClick={() => setAssistantOpen((o) => !o)}
        aria-label={assistantOpen ? 'Close the Garden Assistant' : 'Open the Garden Assistant'}
        title="Garden Assistant"
      >
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <defs>
            <linearGradient id="fab-leaf" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--green-bright)" />
              <stop offset="1" stopColor="var(--green)" />
            </linearGradient>
          </defs>
          <path d="M24 38 C24 30 24 26 24 19" fill="none" stroke="#04130b" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M24 27 C17 27 12.5 22.5 11.5 15.5 C19 15.5 24 20 24 27 Z" fill="#04130b" opacity="0.85" />
          <path d="M24 23 C31 23 35.5 18.5 36.5 11.5 C29 11.5 24 16 24 23 Z" fill="#04130b" />
        </svg>
      </button>

      <AnimatePresence>
        {assistantOpen && (
          <motion.div
            className="assistant-popout glass"
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="assistant-popout-head">
              <span>🌿 Garden Assistant</span>
              <button onClick={() => setAssistantOpen(false)} aria-label="Close">✕</button>
            </div>
            <div className="assistant-popout-body">
              <Suspense fallback={<p>Loading assistant…</p>}>
                <AssistantView />
              </Suspense>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default App;
