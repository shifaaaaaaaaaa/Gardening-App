// ============================================================
// Units & measurement helpers
// ------------------------------------------------------------
// The app stores every measurement in ONE canonical system:
// lengths in centimetres, temperatures in °C. These helpers
// convert to whatever the gardener prefers, only for display.
// Pure functions — no React here.
// ============================================================

// Guess a sensible default from the device's locale. Only a handful
// of countries use imperial measurements day to day; everyone else
// gets metric. The gardener can always override this.
export function defaultUnitSystem() {
  const locale = (typeof navigator !== 'undefined' && navigator.language) || 'en-CA';
  const region = (locale.split('-')[1] || '').toUpperCase();
  const imperialRegions = ['US', 'LR', 'MM']; // USA, Liberia, Myanmar
  return imperialRegions.includes(region) ? 'imperial' : 'metric';
}

// Format a length given in centimetres for display.
export function formatLength(cm, system) {
  if (cm == null) return '—';
  if (system === 'imperial') {
    const inches = cm / 2.54;
    if (inches >= 12) {
      const feet = Math.floor(inches / 12);
      const remainder = Math.round(inches % 12);
      return remainder ? `${feet} ft ${remainder} in` : `${feet} ft`;
    }
    return `${Math.round(inches)} in`;
  }
  return `${Math.round(cm)} cm`;
}

// Format a range of lengths (both in centimetres), e.g. spacing.
export function formatLengthRange(cmMin, cmMax, system) {
  if (cmMin == null && cmMax == null) return '—';
  if (cmMin === cmMax || cmMax == null) return formatLength(cmMin, system);
  if (cmMin == null) return formatLength(cmMax, system);
  return `${formatLength(cmMin, system)} – ${formatLength(cmMax, system)}`;
}

// Format a temperature given in °C for display.
export function formatTemp(celsius, system) {
  if (celsius == null) return '—';
  if (system === 'imperial') {
    return `${Math.round((celsius * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(celsius)}°C`;
}

// The short label for the length unit, used next to input boxes.
export function lengthUnitLabel(system) {
  return system === 'imperial' ? 'in' : 'cm';
}

// Convert a length the gardener TYPED (in their own units) back into
// centimetres for storage.
export function toCm(value, system) {
  const n = Number(value);
  if (Number.isNaN(n)) return null;
  return system === 'imperial' ? n * 2.54 : n;
}

// Convert a stored length (cm) into the gardener's units, for putting
// into an input box they will edit.
export function fromCm(cm, system) {
  if (cm == null) return '';
  return system === 'imperial'
    ? Math.round((cm / 2.54) * 10) / 10
    : Math.round(cm);
}

// ----- Larger units, for beds and plots -----
// A bed measured in centimetres is unwieldy on a homestead, so the
// designer lets the gardener enter in metres or feet as well.

const UNIT_TO_CM = { cm: 1, m: 100, in: 2.54, ft: 30.48 };

// The length units a gardener can choose from, by system.
export function lengthUnitsFor(system) {
  return system === 'imperial' ? ['in', 'ft'] : ['cm', 'm'];
}

// The natural default unit for something big like a bed.
export function defaultBedUnit(system) {
  return system === 'imperial' ? 'ft' : 'm';
}

// Convert a value typed in `unit` into centimetres for storage.
export function unitToCm(value, unit) {
  const n = Number(value);
  if (Number.isNaN(n)) return null;
  return n * (UNIT_TO_CM[unit] || 1);
}

// Convert stored centimetres into `unit`, for showing in an input box.
export function cmToUnit(cm, unit) {
  if (cm == null) return '';
  const value = cm / (UNIT_TO_CM[unit] || 1);
  // Whole numbers for centimetres; two decimals for the larger units.
  return unit === 'cm' ? Math.round(value) : Math.round(value * 100) / 100;
}
