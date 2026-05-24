import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetch('http://localhost:3001/api/plants')
      .then((r) => r.json())
      .then((data) => {
        setPlants(data);
        setLoading(false);
      });
  }, []);

  function openPlant(id) {
    fetch(`http://localhost:3001/api/plants/${id}`)
      .then((r) => r.json())
      .then((data) => setSelected(data));
  }

  if (loading) {
    return <p>Loading the catalog…</p>;
  }

  if (selected) {
    return (
      <div>
        <button onClick={() => setSelected(null)}>← Back to the catalog</button>
        <h1>{selected.name}</h1>
        <p>{selected.category} · {selected.type} · {selected.frostTolerance}</p>
        <ul>
          <li>Sun: {selected.sun}</li>
          <li>Spacing: {selected.spacingCmMin}–{selected.spacingCmMax} cm</li>
          {selected.daysToMaturityMin && (
            <li>Days to maturity: {selected.daysToMaturityMin}–{selected.daysToMaturityMax}</li>
          )}
          <li>Start method: {selected.startMethod}</li>
          <li>Family: {selected.family}</li>
          <li>Native to North America: {selected.native ? 'yes' : 'no'}</li>
          <li>Pollinator value: {selected.pollinatorValue}</li>
        </ul>
        <p>{selected.notes}</p>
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

  return (
    <div>
      <h1>Garden Planner</h1>
      <p>{plants.length} plants in the catalog</p>
      <ul>
        {plants.map((plant) => (
          <li key={plant.id}>
            <button onClick={() => openPlant(plant.id)}>{plant.name}</button>
            {' '}— {plant.category}, {plant.type}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;