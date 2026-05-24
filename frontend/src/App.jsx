import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:3001/api/plants')
      .then((response) => response.json())
      .then((data) => {
        setPlants(data);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <p>Loading the catalog…</p>;
  }

  return (
    <div>
      <h1>Garden Planner</h1>
      <p>{plants.length} plants in the catalog</p>
      <ul>
        {plants.map((plant) => (
          <li key={plant.id}>
            <strong>{plant.name}</strong> — {plant.category}, {plant.type}
            {plant.daysToMaturityMin
              ? ` · ${plant.daysToMaturityMin}–${plant.daysToMaturityMax} days to maturity`
              : ''}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;