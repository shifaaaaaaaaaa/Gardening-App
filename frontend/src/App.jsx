import { useState, useEffect } from 'react';
import './App.css';
import GardensView from './GardensView';
import CalendarView from './CalendarView';
import BedDesigner from './BedDesigner';
import TasksView from './TasksView';
import JournalView from './JournalView';
import HistoryView from './HistoryView';
import ToolsView from './ToolsView';
import ReferenceView from './ReferenceView';
import WeatherView from './WeatherView';
import AssistantView from './AssistantView';
import { useUnits } from './UnitsContext';
import { formatLengthRange } from './units';

function App() {
  const [view, setView] = useState('plants');
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [wishlist, setWishlist] = useState(() => {
    const saved = localStorage.getItem('wishlist');
    return saved ? JSON.parse(saved) : [];
  });
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);
  const { system, toggle } = useUnits();

  useEffect(() => {
    fetch('http://localhost:3001/api/plants')
      .then((r) => r.json())
      .then((data) => {
        setPlants(data);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  function openPlant(id) {
    fetch(`http://localhost:3001/api/plants/${id}`)
      .then((r) => r.json())
      .then((data) => setSelected(data));
  }

  function toggleWishlist(id) {
    setWishlist((current) =>
      current.includes(id)
        ? current.filter((plantId) => plantId !== id)
        : [...current, id]
    );
  }

  // The navigation bar appears on every screen.
  const nav = (
    <nav style={{ marginBottom: '1rem' }}>
      <button onClick={() => setView('plants')} disabled={view === 'plants'}>
        Plants
      </button>{' '}
      <button onClick={() => setView('gardens')} disabled={view === 'gardens'}>
        My Gardens
      </button>{' '}
      <button onClick={() => setView('calendar')} disabled={view === 'calendar'}>
        Calendar
      </button>{' '}
      <button onClick={() => setView('designer')} disabled={view === 'designer'}>
        Designer
      </button>{' '}
      <button onClick={() => setView('tasks')} disabled={view === 'tasks'}>
        Tasks
      </button>{' '}
      <button onClick={() => setView('journal')} disabled={view === 'journal'}>
        Journal
      </button>{' '}
      <button onClick={() => setView('history')} disabled={view === 'history'}>
        History
      </button>{' '}
      <button onClick={() => setView('tools')} disabled={view === 'tools'}>
        Tools
      </button>{' '}
      <button onClick={() => setView('reference')} disabled={view === 'reference'}>
        Reference
      </button>{' '}
      <button onClick={() => setView('weather')} disabled={view === 'weather'}>
        Weather
      </button>{' '}
      <button onClick={() => setView('assistant')} disabled={view === 'assistant'}>
        Assistant
      </button>{' '}
      <button onClick={toggle} title="Switch measurement units">
        Units: {system === 'metric' ? 'Metric (cm, °C)' : 'Imperial (in, °F)'}
      </button>
    </nav>
  );

  // The Gardens area is a separate component.
  if (view === 'gardens') {
    return (
      <div>
        {nav}
        <GardensView />
      </div>
    );
  }

  // The Calendar area is a separate component.
  if (view === 'calendar') {
    return (
      <div>
        {nav}
        <CalendarView />
      </div>
    );
  }

  // The bed designer is a separate component.
  if (view === 'designer') {
    return (
      <div>
        {nav}
        <BedDesigner />
      </div>
    );
  }

  // The tasks list is a separate component.
  if (view === 'tasks') {
    return (
      <div>
        {nav}
        <TasksView />
      </div>
    );
  }

  // The journal is a separate component.
  if (view === 'journal') {
    return (
      <div>
        {nav}
        <JournalView />
      </div>
    );
  }

  // The history view rolls up plantings and journal entries by season.
  if (view === 'history') {
    return (
      <div>
        {nav}
        <HistoryView />
      </div>
    );
  }

  // The tools tab holds calculators (fertilizer, more to come).
  if (view === 'tools') {
    return (
      <div>
        {nav}
        <ToolsView />
      </div>
    );
  }

  // The reference tab is the pest & disease catalog.
  if (view === 'reference') {
    return (
      <div>
        {nav}
        <ReferenceView />
      </div>
    );
  }

  // The weather tab — current/forecast/frost-alerts per garden (Phase 9).
  if (view === 'weather') {
    return (
      <div>
        {nav}
        <WeatherView />
      </div>
    );
  }

  // The assistant tab — the scoped AI agent (gardening Q&A + photo diagnosis).
  if (view === 'assistant') {
    return (
      <div>
        {nav}
        <AssistantView />
      </div>
    );
  }

  // ----- Plants area -----

  if (loading) {
    return (
      <div>
        {nav}
        <p>Loading the catalog…</p>
      </div>
    );
  }

  if (selected) {
    const isWished = wishlist.includes(selected.id);
    return (
      <div>
        {nav}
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

        {/* Verified care tips from cooperative-extension publications. */}
        {/* If the catalog has no verified tip for this plant, we show */}
        {/* nothing rather than guess — better empty than wrong. */}
        {selected.careTips && (
          <div style={{ marginTop: 12, padding: '10px 14px', background: '#f4f7ee', border: '1px solid #d6e0c8', borderRadius: 8 }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 14, textTransform: 'uppercase', color: '#244f30', letterSpacing: 0.5 }}>
              Care tips
            </h3>
            <p style={{ margin: 0 }}>{selected.careTips}</p>
            {selected.careTipsSources && selected.careTipsSources.length > 0 && (
              <p style={{ marginTop: 8, marginBottom: 0, fontSize: 12, color: '#555' }}>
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

        {/* Watch out for — the pest/disease entries that list this */}
        {/* plant as a common host. Click the Reference tab for full detail. */}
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
                    border: '1px solid #eee',
                    borderRadius: 6,
                    fontSize: 13,
                  }}
                >
                  <strong>{pd.name}</strong>{' '}
                  <span style={{ fontSize: 11, color: '#888', textTransform: 'uppercase' }}>
                    {pd.kind} · {pd.severity}
                  </span>
                  <div style={{ color: '#555', marginTop: 2 }}>
                    {pd.symptoms.length > 120 ? pd.symptoms.slice(0, 120) + '…' : pd.symptoms}
                  </div>
                </li>
              ))}
            </ul>
            <p style={{ fontSize: 11, color: '#777', marginTop: -2 }}>
              Full symptoms, organic treatments, and prevention live in the Reference tab.
            </p>
          </div>
        )}

        <h2>Varieties</h2>
        {selected.varieties.length === 0 ? (
          <p>No varieties listed yet.</p>
        ) : (
          <ul>
            {selected.varieties.map((v) => (
              <li key={v.id}>
                <strong>{v.name}</strong>
                {v.daysToMaturity ? ` — ${v.daysToMaturity} days` : ''} · {v.traits}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const visiblePlants = showWishlistOnly
    ? plants.filter((plant) => wishlist.includes(plant.id))
    : plants;

  return (
    <div>
      {nav}
      <h1>Garden Planner</h1>
      <p>
        {plants.length} plants in the catalog · {wishlist.length} on your wishlist
      </p>
      <button onClick={() => setShowWishlistOnly((v) => !v)}>
        {showWishlistOnly ? 'Show all plants' : 'Show my wishlist only'}
      </button>
      {visiblePlants.length === 0 ? (
        <p>Your wishlist is empty. Tap ☆ next to a plant to add it.</p>
      ) : (
        <ul>
          {visiblePlants.map((plant) => (
            <li key={plant.id}>
              <button onClick={() => toggleWishlist(plant.id)}>
                {wishlist.includes(plant.id) ? '★' : '☆'}
              </button>
              {' '}
              <button onClick={() => openPlant(plant.id)}>{plant.name}</button>
              {' '}— {plant.category}, {plant.type}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default App;
