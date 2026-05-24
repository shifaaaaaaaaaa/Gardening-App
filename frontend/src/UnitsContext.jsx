import { createContext, useContext, useState, useEffect } from 'react';
import { defaultUnitSystem } from './units';

// A React "context" lets one value — here, the gardener's units
// preference — be read by any component in the app without passing
// it down through every layer of props.
const UnitsContext = createContext();

// Wrap the whole app in <UnitsProvider> so every screen can read
// and change the preference.
export function UnitsProvider({ children }) {
  const [system, setSystem] = useState(() => {
    // Use a saved choice if there is one; otherwise guess from locale.
    return localStorage.getItem('unitSystem') || defaultUnitSystem();
  });

  // Remember the choice across visits.
  useEffect(() => {
    localStorage.setItem('unitSystem', system);
  }, [system]);

  function toggle() {
    setSystem((s) => (s === 'metric' ? 'imperial' : 'metric'));
  }

  return (
    <UnitsContext.Provider value={{ system, setSystem, toggle }}>
      {children}
    </UnitsContext.Provider>
  );
}

// Any component calls useUnits() to read the current system.
export function useUnits() {
  return useContext(UnitsContext);
}
