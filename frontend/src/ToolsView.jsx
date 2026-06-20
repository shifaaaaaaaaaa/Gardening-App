import { useState, useEffect } from 'react';
import { useUnits } from './UnitsContext';

const API = 'http://localhost:3001';

// ----- Shared conversions and helpers ---------------------------------

const LB_TO_G = 453.59237;
const SQFT_TO_M2 = 0.09290304;
const FT_TO_M = 0.3048;
const IN_TO_CM = 2.54;
const FT3_TO_M3 = 0.0283168466;
const M3_TO_L = 1000;

// Take a number-ish input and return a finite number (or 0).
function num(v) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

// Convert a stored cm-based bed length into the user's chosen units.
function cmToBedUnit(cm, units) {
  return units === 'metric' ? cm / 100 : cm / 30.48;
}
// Convert a typed bed-unit value (m or ft) to centimetres (cm).
function bedUnitToCm(v, units) {
  return units === 'metric' ? num(v) * 100 : num(v) * 30.48;
}
// Convert a typed depth (cm or inches) to centimetres.
function depthToCm(v, units) {
  return units === 'metric' ? num(v) : num(v) * IN_TO_CM;
}

function fmtWeight(grams, units) {
  if (units === 'metric') {
    return grams >= 1000 ? `${(grams / 1000).toFixed(2)} kg` : `${grams.toFixed(0)} g`;
  }
  const lb = grams / LB_TO_G;
  if (lb < 1) return `${(lb * 16).toFixed(1)} oz`;
  return `${lb.toFixed(2)} lb`;
}

function fmtArea(m2, units) {
  if (units === 'metric') return `${m2.toFixed(2)} m²`;
  return `${(m2 / SQFT_TO_M2).toFixed(1)} sq ft`;
}

function fmtVolume(m3, units) {
  if (units === 'metric') {
    if (m3 < 0.5) return `${(m3 * M3_TO_L).toFixed(0)} L`;
    return `${m3.toFixed(2)} m³ (${(m3 * M3_TO_L).toFixed(0)} L)`;
  }
  const ft3 = m3 / FT3_TO_M3;
  const yd3 = ft3 / 27;
  if (ft3 < 27) return `${ft3.toFixed(2)} cu ft`;
  return `${yd3.toFixed(2)} cu yd (${ft3.toFixed(1)} cu ft)`;
}

// A tiny <BedPicker> that flattens beds from every garden, lets the
// gardener pick one, and calls back with bed dimensions in their units.
function BedPicker({ allBeds, value, units, onPick, onClear }) {
  return (
    <label>
      Bed (optional — autofills size):{' '}
      <select
        value={value}
        onChange={(e) => {
          const id = e.target.value;
          if (!id) {
            onClear && onClear();
            return;
          }
          const bed = allBeds.find((b) => b.id === id);
          if (bed) {
            onPick({
              id: bed.id,
              length: cmToBedUnit(bed.lengthCm, units).toFixed(2),
              width: cmToBedUnit(bed.widthCm, units).toFixed(2),
              bed,
            });
          }
        }}
      >
        <option value="">— enter dimensions manually —</option>
        {allBeds.map((b) => (
          <option key={b.id} value={b.id}>
            {b.label}
          </option>
        ))}
      </select>
    </label>
  );
}

// ----- Fertilizer calculator ------------------------------------------

const FERT_PRESETS = [
  { id: 'custom', name: 'Custom (enter NPK below)', n: 10, p: 10, k: 10 },
  { id: '10-10-10', name: 'Balanced synthetic 10-10-10', n: 10, p: 10, k: 10 },
  { id: '5-10-10', name: 'Vegetable 5-10-10', n: 5, p: 10, k: 10 },
  { id: 'urea', name: 'Urea / high-N synthetic 21-0-0', n: 21, p: 0, k: 0 },
  { id: 'compost', name: 'Compost (approx.) 1-1-1', n: 1, p: 1, k: 1 },
  { id: 'fish', name: 'Fish emulsion ~5-1-1', n: 5, p: 1, k: 1 },
  { id: 'blood', name: 'Blood meal 12-0-0', n: 12, p: 0, k: 0 },
  { id: 'bone', name: 'Bone meal 3-15-0', n: 3, p: 15, k: 0 },
  { id: 'kelp', name: 'Kelp meal 1-0-2', n: 1, p: 0, k: 2 },
  { id: 'alfalfa', name: 'Alfalfa meal 2.5-0.5-2.5', n: 2.5, p: 0.5, k: 2.5 },
];

const FERT_APPLICATION_RATES = [
  { descriptor: 'Light feeders', lbsPer1000: 1 },
  { descriptor: 'Average vegetables', lbsPer1000: 2 },
  { descriptor: 'Heavy feeders — corn, tomatoes, brassicas', lbsPer1000: 3 },
  { descriptor: 'Mid-season top-dress', lbsPer1000: 0.5 },
];

function fmtRateLabel(rate, units) {
  if (units === 'metric') {
    const gPerM2 = (rate.lbsPer1000 * LB_TO_G) / (1000 * SQFT_TO_M2);
    return `${rate.descriptor} (~${gPerM2.toFixed(1)} g N / m²)`;
  }
  return `${rate.descriptor} (${rate.lbsPer1000} lb N / 1000 sq ft)`;
}

function FertilizerCalculator({ allBeds, units }) {
  const [presetId, setPresetId] = useState('10-10-10');
  const [nPct, setNPct] = useState(10);
  const [pPct, setPPct] = useState(10);
  const [kPct, setKPct] = useState(10);
  const [pickedBedId, setPickedBedId] = useState('');
  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');
  const [rateLbsPer1000, setRateLbsPer1000] = useState(2);
  const [costPerBag, setCostPerBag] = useState('');
  const [bagSize, setBagSize] = useState('');

  function pickPreset(id) {
    setPresetId(id);
    const preset = FERT_PRESETS.find((p) => p.id === id);
    if (preset && id !== 'custom') {
      setNPct(preset.n);
      setPPct(preset.p);
      setKPct(preset.k);
    }
  }

  function compute() {
    const l = num(length);
    const w = num(width);
    if (l <= 0 || w <= 0 || nPct <= 0) return null;
    const areaM2 = units === 'metric' ? l * w : l * w * SQFT_TO_M2;
    const areaSqft = areaM2 / SQFT_TO_M2;
    const targetNG = ((rateLbsPer1000 * areaSqft) / 1000) * LB_TO_G;
    const fertGrams = targetNG / (nPct / 100);
    const fertP = fertGrams * (pPct / 100);
    const fertK = fertGrams * (kPct / 100);
    const bagG = num(bagSize) * (units === 'metric' ? 1000 : LB_TO_G);
    const bagCost = num(costPerBag);
    const cost = bagG > 0 && bagCost > 0 ? (fertGrams / bagG) * bagCost : null;
    return { areaM2, targetNG, fertGrams, fertP, fertK, cost };
  }

  const result = compute();

  return (
    <div>
      <h3>Fertilizer calculator</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: -6 }}>
        How much of a given fertilizer to spread on a bed to hit a target nitrogen rate.
        The N-P-K numbers on a bag mean nitrogen, phosphate (P₂O₅), and potash (K₂O) as
        percentages by weight.
      </p>

      <div style={{ marginTop: 10 }}>
        <label>
          Fertilizer:{' '}
          <select value={presetId} onChange={(e) => pickPreset(e.target.value)}>
            {FERT_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
        {[
          ['N %', nPct, setNPct],
          ['P %', pPct, setPPct],
          ['K %', kPct, setKPct],
        ].map(([label, value, setter]) => (
          <label key={label}>
            {label}:{' '}
            <input
              type="number"
              value={value}
              onChange={(e) => {
                setter(num(e.target.value));
                setPresetId('custom');
              }}
              size={5}
              min={0}
              max={100}
              step={0.1}
            />
          </label>
        ))}
      </div>

      <div style={{ marginTop: 12 }}>
        <BedPicker
          allBeds={allBeds}
          value={pickedBedId}
          units={units}
          onPick={({ id, length: l, width: w }) => {
            setPickedBedId(id);
            setLength(l);
            setWidth(w);
          }}
          onClear={() => setPickedBedId('')}
        />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
        <label>
          Length ({units === 'metric' ? 'm' : 'ft'}):{' '}
          <input
            type="number"
            value={length}
            onChange={(e) => {
              setLength(e.target.value);
              setPickedBedId('');
            }}
            size={6}
            min={0}
            step={0.01}
          />
        </label>
        <label>
          Width ({units === 'metric' ? 'm' : 'ft'}):{' '}
          <input
            type="number"
            value={width}
            onChange={(e) => {
              setWidth(e.target.value);
              setPickedBedId('');
            }}
            size={6}
            min={0}
            step={0.01}
          />
        </label>
      </div>

      <div style={{ marginTop: 12 }}>
        <label>
          Target nitrogen rate:{' '}
          <select
            value={rateLbsPer1000}
            onChange={(e) => setRateLbsPer1000(num(e.target.value))}
          >
            {FERT_APPLICATION_RATES.map((r) => (
              <option key={r.lbsPer1000} value={r.lbsPer1000}>
                {fmtRateLabel(r, units)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <label>
          Bag size ({units === 'metric' ? 'kg' : 'lb'}, optional):{' '}
          <input
            type="number"
            value={bagSize}
            onChange={(e) => setBagSize(e.target.value)}
            size={6}
            min={0}
            step={0.1}
          />
        </label>
        <label>
          Cost per bag ($, optional):{' '}
          <input
            type="number"
            value={costPerBag}
            onChange={(e) => setCostPerBag(e.target.value)}
            size={6}
            min={0}
            step={0.01}
          />
        </label>
      </div>

      <ResultPanel>
        {!result ? (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Enter a bed length and width to see the suggested amount.
          </p>
        ) : (
          <>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Bed area: <strong>{fmtArea(result.areaM2, units)}</strong>
            </div>
            <div style={{ marginTop: 10, fontSize: 16 }}>
              Apply{' '}
              <strong style={{ color: 'var(--green-bright)' }}>{fmtWeight(result.fertGrams, units)}</strong>{' '}
              of {FERT_PRESETS.find((p) => p.id === presetId)?.name || 'this fertilizer'}.
            </div>
            <div style={{ marginTop: 6, fontSize: 13, color: 'var(--text-muted)' }}>
              That delivers ~{fmtWeight(result.targetNG, units)} of N,{' '}
              {fmtWeight(result.fertP, units)} of P₂O₅, and{' '}
              {fmtWeight(result.fertK, units)} of K₂O.
            </div>
            {result.cost != null && (
              <div style={{ marginTop: 6, fontSize: 13 }}>
                Estimated cost for this bed: <strong>${result.cost.toFixed(2)}</strong>
              </div>
            )}
            <Note>
              Heads-up: a planning estimate, not soil-science advice. Always read the bag's
              instructions for safe maximums; too much N burns roots and pollutes runoff.
            </Note>
          </>
        )}
      </ResultPanel>
    </div>
  );
}

// ----- Compost / mulch / soil-volume calculator -----------------------

const VOLUME_MATERIALS = [
  { id: 'compost-top', name: 'Compost — top-dress', defaultInches: 2 },
  { id: 'compost-work', name: 'Compost — work into soil', defaultInches: 4 },
  { id: 'mulch', name: 'Mulch (wood chips, straw, leaves)', defaultInches: 3 },
  { id: 'raised-fill', name: 'Raised-bed fill (soil mix)', defaultInches: 10 },
  { id: 'lasagna', name: 'Lasagna / sheet mulch (deep layer)', defaultInches: 8 },
  { id: 'custom', name: 'Custom (enter your own depth)', defaultInches: 2 },
];

function SoilVolumeCalculator({ allBeds, units }) {
  const [materialId, setMaterialId] = useState('compost-top');
  const [pickedBedId, setPickedBedId] = useState('');
  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');
  // Depth is stored in the unit the gardener is typing in (cm or in).
  const [depth, setDepth] = useState(() => {
    const m = VOLUME_MATERIALS.find((x) => x.id === 'compost-top');
    return units === 'metric' ? (m.defaultInches * IN_TO_CM).toFixed(0) : String(m.defaultInches);
  });

  function pickMaterial(id) {
    setMaterialId(id);
    const m = VOLUME_MATERIALS.find((x) => x.id === id);
    if (!m || id === 'custom') return;
    setDepth(units === 'metric' ? (m.defaultInches * IN_TO_CM).toFixed(0) : String(m.defaultInches));
  }

  function compute() {
    const lengthCm = bedUnitToCm(length, units);
    const widthCm = bedUnitToCm(width, units);
    const depthCm = depthToCm(depth, units);
    if (lengthCm <= 0 || widthCm <= 0 || depthCm <= 0) return null;
    // Volume in cubic metres: (cm × cm × cm) / 1,000,000.
    const volumeM3 = (lengthCm * widthCm * depthCm) / 1_000_000;
    const areaM2 = (lengthCm * widthCm) / 10_000;
    // Rough bag estimate. A typical retail bag of compost or mulch is
    // about 50 L (≈ 2 cu ft) — we round up to whole bags.
    const litres = volumeM3 * M3_TO_L;
    const bagsApprox = litres > 0 ? Math.ceil(litres / 50) : 0;
    return { volumeM3, areaM2, bagsApprox };
  }

  const result = compute();

  return (
    <div>
      <h3>Compost / mulch / soil-volume calculator</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: -6 }}>
        How much material to top a bed at a target depth, or fill a brand-new raised bed.
      </p>

      <div style={{ marginTop: 10 }}>
        <label>
          Material:{' '}
          <select value={materialId} onChange={(e) => pickMaterial(e.target.value)}>
            {VOLUME_MATERIALS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div style={{ marginTop: 12 }}>
        <BedPicker
          allBeds={allBeds}
          value={pickedBedId}
          units={units}
          onPick={({ id, length: l, width: w }) => {
            setPickedBedId(id);
            setLength(l);
            setWidth(w);
          }}
          onClear={() => setPickedBedId('')}
        />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
        <label>
          Length ({units === 'metric' ? 'm' : 'ft'}):{' '}
          <input
            type="number"
            value={length}
            onChange={(e) => {
              setLength(e.target.value);
              setPickedBedId('');
            }}
            size={6}
            min={0}
            step={0.01}
          />
        </label>
        <label>
          Width ({units === 'metric' ? 'm' : 'ft'}):{' '}
          <input
            type="number"
            value={width}
            onChange={(e) => {
              setWidth(e.target.value);
              setPickedBedId('');
            }}
            size={6}
            min={0}
            step={0.01}
          />
        </label>
        <label>
          Depth ({units === 'metric' ? 'cm' : 'in'}):{' '}
          <input
            type="number"
            value={depth}
            onChange={(e) => {
              setDepth(e.target.value);
              setMaterialId('custom');
            }}
            size={5}
            min={0}
            step={0.1}
          />
        </label>
      </div>

      <ResultPanel>
        {!result ? (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Enter the bed's length, width, and the depth of material you want to spread.
          </p>
        ) : (
          <>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Bed area: <strong>{fmtArea(result.areaM2, units)}</strong>
            </div>
            <div style={{ marginTop: 10, fontSize: 16 }}>
              You'll need <strong style={{ color: 'var(--green-bright)' }}>{fmtVolume(result.volumeM3, units)}</strong>{' '}
              of {VOLUME_MATERIALS.find((m) => m.id === materialId)?.name.toLowerCase() || 'material'}.
            </div>
            <div style={{ marginTop: 6, fontSize: 13, color: 'var(--text-muted)' }}>
              That's roughly <strong>{result.bagsApprox}</strong> standard{' '}
              {units === 'metric' ? '50-L' : '2-cu-ft'} bag(s) from a garden centre, or about{' '}
              <strong>{(result.volumeM3 / 0.764555).toFixed(2)} cubic yard(s)</strong> in bulk-delivery terms.
            </div>
            <Note>
              Bulk compost in cubic yards is usually much cheaper than bags. A typical pickup
              truck holds about 2 cubic yards (≈ 1.5 m³).
            </Note>
          </>
        )}
      </ResultPanel>
    </div>
  );
}

// ----- pH adjuster (lime / sulfur) -----------------------------------

// Pounds per 100 sq ft to shift soil pH by 1 unit. Numbers are typical
// rates from US extension-service publications. The home gardener
// shouldn't apply more than about 1 pH unit's worth at one time — bigger
// adjustments take several seasons and re-testing.
const PH_RATES = {
  lime: { sandy: 3.5, loamy: 5, clay: 7.5 },
  sulfur: { sandy: 1, loamy: 1.5, clay: 2 },
};

function PhAdjusterCalculator({ allBeds, gardens, units }) {
  const [pickedBedId, setPickedBedId] = useState('');
  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');
  const [currentPh, setCurrentPh] = useState('');
  const [targetPh, setTargetPh] = useState('6.5');
  const [soilType, setSoilType] = useState('loamy');
  // Tracks where the current pH came from, so the gardener can see
  // we pre-filled it from their soil-test record.
  const [phSource, setPhSource] = useState(null);

  // When a bed is picked, also try to fill the current pH from the
  // most recent soil test for that bed (or the garden as a whole).
  function pickBed({ id, length: l, width: w, bed }) {
    setPickedBedId(id);
    setLength(l);
    setWidth(w);
    setPhSource(null);
    if (!bed) return;
    // Find the garden owning this bed by scanning the gardens prop.
    const garden = gardens.find((g) => g.beds.some((b) => b.id === id));
    if (!garden) return;
    // soilTests come back sorted desc by date.
    const tests = garden.soilTests || [];
    const bedTest = tests.find((t) => t.bedId === id && t.ph);
    if (bedTest) {
      setCurrentPh(bedTest.ph);
      setPhSource(`from bed soil test on ${new Date(bedTest.date).toLocaleDateString()}`);
      return;
    }
    const gardenTest = tests.find((t) => !t.bedId && t.ph);
    if (gardenTest) {
      setCurrentPh(gardenTest.ph);
      setPhSource(`from whole-garden soil test on ${new Date(gardenTest.date).toLocaleDateString()}`);
    }
  }

  function compute() {
    const cur = num(currentPh);
    const tgt = num(targetPh);
    const lengthCm = bedUnitToCm(length, units);
    const widthCm = bedUnitToCm(width, units);
    if (cur <= 0 || tgt <= 0 || lengthCm <= 0 || widthCm <= 0) return null;
    const areaM2 = (lengthCm * widthCm) / 10_000;
    const areaSqft = areaM2 / SQFT_TO_M2;
    const diff = tgt - cur;
    if (Math.abs(diff) < 0.05) return { areaM2, unchanged: true };
    const material = diff > 0 ? 'lime' : 'sulfur';
    const ratePer100 = PH_RATES[material][soilType];
    // Lime/sulfur rates aren't strictly linear past 1 pH unit, so we
    // cap the recommended single application at 1 pH unit's worth and
    // surface a warning. The gardener can retest in 6 months and apply
    // again if needed.
    const safeDiff = Math.min(Math.abs(diff), 1);
    const lbsPer100 = ratePer100 * safeDiff;
    const lbsTotal = (lbsPer100 * areaSqft) / 100;
    const grams = lbsTotal * LB_TO_G;
    return {
      areaM2,
      diff,
      material,
      grams,
      requiresMultipleSeasons: Math.abs(diff) > 1.05,
      safeDiff,
    };
  }

  const result = compute();

  return (
    <div>
      <h3>pH adjuster (lime / sulfur)</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: -6 }}>
        Tells you how much garden lime to raise an acidic soil, or how much elemental sulfur
        to lower an alkaline one. Vegetables generally prefer pH 6.0–6.8; blueberries like 4.5–5.5;
        most lawns are happy at 6.5–7.0.
      </p>

      <div style={{ marginTop: 12 }}>
        <BedPicker
          allBeds={allBeds}
          value={pickedBedId}
          units={units}
          onPick={pickBed}
          onClear={() => {
            setPickedBedId('');
            setPhSource(null);
          }}
        />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
        <label>
          Length ({units === 'metric' ? 'm' : 'ft'}):{' '}
          <input
            type="number"
            value={length}
            onChange={(e) => {
              setLength(e.target.value);
              setPickedBedId('');
            }}
            size={6}
            min={0}
            step={0.01}
          />
        </label>
        <label>
          Width ({units === 'metric' ? 'm' : 'ft'}):{' '}
          <input
            type="number"
            value={width}
            onChange={(e) => {
              setWidth(e.target.value);
              setPickedBedId('');
            }}
            size={6}
            min={0}
            step={0.01}
          />
        </label>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
        <label>
          Current pH:{' '}
          <input
            type="number"
            value={currentPh}
            onChange={(e) => {
              setCurrentPh(e.target.value);
              setPhSource(null);
            }}
            placeholder="e.g. 5.8"
            size={5}
            min={0}
            max={14}
            step={0.1}
          />
        </label>
        <label>
          Target pH:{' '}
          <input
            type="number"
            value={targetPh}
            onChange={(e) => setTargetPh(e.target.value)}
            size={5}
            min={0}
            max={14}
            step={0.1}
          />
        </label>
        <label>
          Soil type:{' '}
          <select value={soilType} onChange={(e) => setSoilType(e.target.value)}>
            <option value="sandy">Sandy (drains fast)</option>
            <option value="loamy">Loamy (typical garden soil)</option>
            <option value="clay">Clay (holds water, slow to drain)</option>
          </select>
        </label>
      </div>
      {phSource && (
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Pre-filled {phSource}.</div>
      )}

      <ResultPanel>
        {!result ? (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Enter the bed dimensions, current pH, and target pH.
          </p>
        ) : result.unchanged ? (
          <p style={{ margin: 0, color: 'var(--green-bright)' }}>
            Already at target — no adjustment needed.
          </p>
        ) : (
          <>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Bed area: <strong>{fmtArea(result.areaM2, units)}</strong> · soil type:{' '}
              <strong>{soilType}</strong> · target shift: {result.diff > 0 ? '+' : ''}
              {result.diff.toFixed(1)} pH units
            </div>
            <div style={{ marginTop: 10, fontSize: 16 }}>
              Apply{' '}
              <strong style={{ color: 'var(--green-bright)' }}>{fmtWeight(result.grams, units)}</strong>{' '}
              of {result.material === 'lime' ? 'garden lime (ground limestone)' : 'elemental sulfur'}.
            </div>
            {result.requiresMultipleSeasons && (
              <Note kind="warn">
                That's more than a 1-unit shift — applying it all at once can shock the
                soil biology. We've capped this recommendation at 1 pH unit's worth (~
                {result.safeDiff.toFixed(1)} units). Retest in 6 months and apply again
                if you haven't reached the target.
              </Note>
            )}
            <Note>
              Mix into the top 6 inches (15 cm) of soil if you can; rates for surface
              application are usually higher. Water in well. Re-test before fertilizing —
              pH changes how nutrients are absorbed.
            </Note>
          </>
        )}
      </ResultPanel>
    </div>
  );
}

// ----- Plant spacing → quantity --------------------------------------

// Square-foot gardening per-square counts, indexed by the minimum
// spacing in cm. The traditional SFG ladder is 1 / 4 / 9 / 16 per square
// foot depending on the plant's mature size.
function sfgPerSquare(spacingCm) {
  if (spacingCm < 10) return 16;
  if (spacingCm < 15) return 9;
  if (spacingCm < 30) return 4;
  if (spacingCm < 45) return 1;
  return null; // bigger plants need more than one square
}

function SpacingCalculator({ allBeds, plants, units }) {
  const [pickedBedId, setPickedBedId] = useState('');
  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');
  const [pickedPlantId, setPickedPlantId] = useState('');
  const [spacingStrategy, setSpacingStrategy] = useState('min'); // 'min' or 'max'

  function compute() {
    const lengthCm = bedUnitToCm(length, units);
    const widthCm = bedUnitToCm(width, units);
    const plant = plants.find((p) => p.id === pickedPlantId);
    if (lengthCm <= 0 || widthCm <= 0 || !plant) return null;

    const spacingCm =
      spacingStrategy === 'min' ? plant.spacingCmMin : plant.spacingCmMax;
    const spacingCmAvg = (plant.spacingCmMin + plant.spacingCmMax) / 2;

    // Traditional grid: how many fit along × how many across.
    // We use floor(L / spacing) + 1 so a 60 cm bed at 30 cm spacing
    // holds 3 plants (at 0, 30, 60) — same way you'd actually plant it.
    const alongLength = Math.max(0, Math.floor(lengthCm / spacingCm) + 1);
    const acrossWidth = Math.max(0, Math.floor(widthCm / spacingCm) + 1);
    const traditional = alongLength * acrossWidth;

    // Square-foot gardening: number of 1 sq ft squares × per-square count.
    const sqAlongLength = Math.floor(lengthCm / 30.48);
    const sqAcrossWidth = Math.floor(widthCm / 30.48);
    const squares = sqAlongLength * sqAcrossWidth;
    const perSquare = sfgPerSquare(spacingCm);
    let sfgTotal;
    if (perSquare !== null) {
      sfgTotal = squares * perSquare;
    } else {
      // Plants too big for SFG squares — estimate by area-per-plant.
      const sqftPerPlant = Math.ceil((spacingCm / 30.48) ** 2);
      sfgTotal = sqftPerPlant > 0 ? Math.floor(squares / sqftPerPlant) : 0;
    }

    const areaM2 = (lengthCm * widthCm) / 10_000;
    return {
      areaM2,
      spacingCm,
      spacingCmAvg,
      traditional,
      sfgTotal,
      perSquare,
      squares,
      plant,
    };
  }

  const result = compute();

  return (
    <div>
      <h3>Plant spacing → quantity</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: -6 }}>
        Pick a crop and a bed; we'll work out how many plants fit using both traditional
        row spacing and the more intensive square-foot-gardening layout.
      </p>

      <div style={{ marginTop: 12 }}>
        <BedPicker
          allBeds={allBeds}
          value={pickedBedId}
          units={units}
          onPick={({ id, length: l, width: w }) => {
            setPickedBedId(id);
            setLength(l);
            setWidth(w);
          }}
          onClear={() => setPickedBedId('')}
        />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
        <label>
          Length ({units === 'metric' ? 'm' : 'ft'}):{' '}
          <input
            type="number"
            value={length}
            onChange={(e) => {
              setLength(e.target.value);
              setPickedBedId('');
            }}
            size={6}
            min={0}
            step={0.01}
          />
        </label>
        <label>
          Width ({units === 'metric' ? 'm' : 'ft'}):{' '}
          <input
            type="number"
            value={width}
            onChange={(e) => {
              setWidth(e.target.value);
              setPickedBedId('');
            }}
            size={6}
            min={0}
            step={0.01}
          />
        </label>
      </div>

      <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <label>
          Plant:{' '}
          <select value={pickedPlantId} onChange={(e) => setPickedPlantId(e.target.value)}>
            <option value="">— choose a plant from the catalog —</option>
            {plants.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Spacing strategy:{' '}
          <select
            value={spacingStrategy}
            onChange={(e) => setSpacingStrategy(e.target.value)}
          >
            <option value="min">Tight (catalog minimum — max yield, may crowd)</option>
            <option value="max">Generous (catalog maximum — easier airflow)</option>
          </select>
        </label>
      </div>

      <ResultPanel>
        {!result ? (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Pick a plant and enter bed dimensions to see how many fit.
          </p>
        ) : (
          <>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Bed area: <strong>{fmtArea(result.areaM2, units)}</strong> · {result.plant.name}{' '}
              recommended spacing:{' '}
              <strong>
                {result.plant.spacingCmMin}–{result.plant.spacingCmMax} cm
              </strong>{' '}
              (using <strong>{result.spacingCm} cm</strong>)
            </div>

            <div style={{ marginTop: 12, display: 'flex', gap: 18, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Traditional rows
                </div>
                <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--green-bright)' }}>
                  {result.traditional}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>plants</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Square-foot gardening
                </div>
                <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--green-bright)' }}>
                  {result.sfgTotal}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  plants ({result.squares} square{result.squares === 1 ? '' : 's'}
                  {result.perSquare ? `, ${result.perSquare}/sq ft` : ', big plants'})
                </div>
              </div>
            </div>

            <Note>
              {result.plant.companionGoodWith && result.plant.companionGoodWith.length
                ? `Nice neighbours for ${result.plant.name}: ${result.plant.companionGoodWith
                    .slice(0, 4)
                    .join(', ')}.`
                : 'Designer tab has companion-planting hints once you place this on a bed.'}
            </Note>
          </>
        )}
      </ResultPanel>
    </div>
  );
}

// ----- Watering needs calculator (Phase 9, session 9.7) --------------

// Common weekly water targets, expressed in mm/week so the metric/imperial
// flip works without converting the canonical target. 1 inch ≈ 25.4 mm.
const WATER_TARGETS = [
  { descriptor: 'Light feeders / established perennials', mm: 13 },
  { descriptor: 'Vegetables — the standard 1 inch/week', mm: 25 },
  { descriptor: 'Heavy feeders / fruiting in hot weather', mm: 38 },
];

function fmtWaterTargetLabel(target, units) {
  if (units === 'metric') return `${target.descriptor} (~${target.mm} mm/week)`;
  return `${target.descriptor} (~${(target.mm / 25.4).toFixed(2)} in/week)`;
}

function WateringCalculator({ allBeds, gardens, units }) {
  const [pickedGardenId, setPickedGardenId] = useState(
    gardens.find((g) => g.latitude != null)?.id || ''
  );
  const [pickedBedId, setPickedBedId] = useState('');
  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');
  const [targetMm, setTargetMm] = useState(25);
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch weather whenever the picked garden changes (and has a location).
  useEffect(() => {
    if (!pickedGardenId) return;
    const g = gardens.find((x) => x.id === pickedGardenId);
    if (!g || g.latitude == null) {
      setWeather(null);
      return;
    }
    setLoading(true);
    setWeatherError(null);
    fetch(`${API}/api/gardens/${g.id}/weather`)
      .then((r) => (r.ok ? r.json() : r.json().then((b) => Promise.reject(b))))
      .then(setWeather)
      .catch((err) => setWeatherError(err?.error || 'Could not load weather'))
      .finally(() => setLoading(false));
  }, [pickedGardenId, gardens]);

  // Pick a bed → fill dimensions in user units.
  function pickBed({ id, length: l, width: w }) {
    setPickedBedId(id);
    setLength(l);
    setWidth(w);
  }

  // Compute per-bed water needed for the deficit week.
  function compute() {
    if (!weather || !weather.watering) return null;
    const lengthCm = bedUnitToCm(length, units);
    const widthCm = bedUnitToCm(width, units);
    if (lengthCm <= 0 || widthCm <= 0) return { weather: weather.watering, bedSpecific: null };
    const areaM2 = (lengthCm * widthCm) / 10_000;
    // Use the user-chosen target instead of the API's default 25 mm.
    const deficitMm = Math.max(0, targetMm - weather.watering.precipMm);
    // litres needed = mm × m² (1 mm over 1 m² = 1 litre)
    const litres = deficitMm * areaM2;
    return {
      areaM2,
      deficitMm,
      litres,
      precipForecastMm: weather.watering.precipMm,
      etForecastMm: weather.watering.etMm,
    };
  }
  const result = compute();

  // Display: pretty weekly water volume in either system.
  function fmtVolume(L) {
    if (units === 'metric') {
      if (L < 10) return `${L.toFixed(1)} L`;
      return `${L.toFixed(0)} L`;
    }
    const gal = L * 0.264172;
    return `${gal.toFixed(1)} US gal`;
  }
  function fmtMm(mm) {
    if (units === 'metric') return `${mm.toFixed(1)} mm`;
    return `${(mm / 25.4).toFixed(2)} in`;
  }

  const gardensWithLocation = gardens.filter((g) => g.latitude != null);

  return (
    <div>
      <h3>Watering needs (weather-aware)</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: -6 }}>
        Uses the live Open-Meteo forecast to figure out how much rain is coming next week,
        compares against a weekly water target, and tells you how much to top up by hand —
        in litres or gallons for the specific bed you choose.
      </p>

      {gardensWithLocation.length === 0 ? (
        <div style={{ padding: 12, background: 'color-mix(in oklab, var(--gold) 16%, var(--glass-bg-2))', border: '1px solid var(--gold)', borderRadius: 8 }}>
          None of your gardens has a location set yet. Open the <strong>Weather</strong> tab,
          pick a garden, and search a nearby city — this calculator unlocks as soon as one is set.
        </div>
      ) : (
        <>
          <div style={{ marginTop: 10 }}>
            <label>
              Garden:{' '}
              <select
                value={pickedGardenId}
                onChange={(e) => setPickedGardenId(e.target.value)}
              >
                {gardensWithLocation.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                    {g.locationName ? ` — ${g.locationName}` : ''}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div style={{ marginTop: 10 }}>
            <BedPicker
              allBeds={allBeds}
              value={pickedBedId}
              units={units}
              onPick={pickBed}
              onClear={() => setPickedBedId('')}
            />
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
            <label>
              Length ({units === 'metric' ? 'm' : 'ft'}):{' '}
              <input
                type="number"
                value={length}
                onChange={(e) => {
                  setLength(e.target.value);
                  setPickedBedId('');
                }}
                size={6}
                min={0}
                step={0.01}
              />
            </label>
            <label>
              Width ({units === 'metric' ? 'm' : 'ft'}):{' '}
              <input
                type="number"
                value={width}
                onChange={(e) => {
                  setWidth(e.target.value);
                  setPickedBedId('');
                }}
                size={6}
                min={0}
                step={0.01}
              />
            </label>
          </div>

          <div style={{ marginTop: 10 }}>
            <label>
              Target weekly water:{' '}
              <select value={targetMm} onChange={(e) => setTargetMm(num(e.target.value))}>
                {WATER_TARGETS.map((t) => (
                  <option key={t.mm} value={t.mm}>
                    {fmtWaterTargetLabel(t, units)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <ResultPanel>
            {loading && <p style={{ margin: 0 }}>Loading forecast…</p>}
            {weatherError && <p style={{ margin: 0, color: 'var(--danger)' }}>{weatherError}</p>}
            {!loading && !weatherError && weather && result && (
              <>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Forecast rain (next 7 days):{' '}
                  <strong>{fmtMm(result.precipForecastMm)}</strong> · evapotranspiration:{' '}
                  {fmtMm(result.etForecastMm)} · target:{' '}
                  {fmtMm(targetMm)}
                </div>
                {result.bedSpecific === null ? (
                  <div style={{ marginTop: 10 }}>
                    Enter a bed size to see the per-bed volume.
                  </div>
                ) : (
                  <>
                    <div style={{ marginTop: 10, fontSize: 16 }}>
                      Water shortfall:{' '}
                      <strong style={{ color: 'var(--green-bright)' }}>
                        {fmtMm(result.deficitMm)}
                      </strong>{' '}
                      = <strong>{fmtVolume(result.litres)}</strong> for this bed
                      ({fmtArea(result.areaM2, units)}).
                    </div>
                    {result.deficitMm === 0 && (
                      <Note>Rain is forecast to cover the week — no supplemental watering needed.</Note>
                    )}
                  </>
                )}
              </>
            )}
          </ResultPanel>
        </>
      )}
    </div>
  );
}

// ----- Growing Degree Day calculator (Phase 9, session 9.7) ----------

const GDD_BASES = [
  { label: 'Cool-season crops (40°F / 4.4°C)', baseC: 4.4 },
  { label: 'Most warm-season crops (50°F / 10°C)', baseC: 10 },
  { label: 'Heat-loving crops — okra, melons (60°F / 15.6°C)', baseC: 15.6 },
];

function GddCalculator({ gardens, units }) {
  const [pickedGardenId, setPickedGardenId] = useState(
    gardens.find((g) => g.latitude != null)?.id || ''
  );
  const [baseC, setBaseC] = useState(10);
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!pickedGardenId) return;
    const g = gardens.find((x) => x.id === pickedGardenId);
    if (!g || g.latitude == null) {
      setWeather(null);
      return;
    }
    setLoading(true);
    setError(null);
    fetch(`${API}/api/gardens/${g.id}/weather`)
      .then((r) => (r.ok ? r.json() : r.json().then((b) => Promise.reject(b))))
      .then(setWeather)
      .catch((err) => setError(err?.error || 'Could not load weather'))
      .finally(() => setLoading(false));
  }, [pickedGardenId, gardens]);

  // Standard GDD: max(0, ((Tmax + Tmin)/2) - Tbase) per day, summed.
  // Returns rows with daily GDD + a running total for the forecast window.
  function compute() {
    if (!weather || !weather.daily) return null;
    let running = 0;
    const rows = weather.daily.map((d) => {
      const avg = d.maxC != null && d.minC != null ? (d.maxC + d.minC) / 2 : null;
      const gdd = avg != null ? Math.max(0, avg - baseC) : null;
      if (gdd != null) running += gdd;
      return { date: d.date, avgC: avg, gdd, runningTotal: running };
    });
    return { rows, totalForWeek: running };
  }
  const result = compute();

  // Display helper — GDDs are often shown in Fahrenheit days for US sources;
  // metric users may prefer C-days. We show both.
  function fmtGdd(gddC) {
    const gddF = gddC * 1.8;
    return units === 'metric'
      ? `${gddC.toFixed(1)} GDD°C`
      : `${gddF.toFixed(1)} GDD°F (${gddC.toFixed(1)} °C)`;
  }

  const gardensWithLocation = gardens.filter((g) => g.latitude != null);

  return (
    <div>
      <h3>Growing-degree days (next 7 days)</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: -6 }}>
        GDDs measure accumulated heat. Many crops and pests reach milestones at known GDD
        thresholds (corn silking, squash vine borer emergence, etc.). This shows how much
        heat your forecast adds this week — useful for re-checking weekly. Full-season
        accumulation will land when we wire historical data in.
      </p>

      {gardensWithLocation.length === 0 ? (
        <div style={{ padding: 12, background: 'color-mix(in oklab, var(--gold) 16%, var(--glass-bg-2))', border: '1px solid var(--gold)', borderRadius: 8 }}>
          Set at least one garden's location on the <strong>Weather</strong> tab to use this.
        </div>
      ) : (
        <>
          <div style={{ marginTop: 10 }}>
            <label>
              Garden:{' '}
              <select
                value={pickedGardenId}
                onChange={(e) => setPickedGardenId(e.target.value)}
              >
                {gardensWithLocation.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                    {g.locationName ? ` — ${g.locationName}` : ''}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div style={{ marginTop: 10 }}>
            <label>
              Base temperature:{' '}
              <select value={baseC} onChange={(e) => setBaseC(num(e.target.value))}>
                {GDD_BASES.map((b) => (
                  <option key={b.baseC} value={b.baseC}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <ResultPanel>
            {loading && <p style={{ margin: 0 }}>Loading forecast…</p>}
            {error && <p style={{ margin: 0, color: 'var(--danger)' }}>{error}</p>}
            {!loading && !error && result && (
              <>
                <div style={{ fontSize: 16, marginBottom: 8 }}>
                  This week adds{' '}
                  <strong style={{ color: 'var(--green-bright)' }}>{fmtGdd(result.totalForWeek)}</strong>{' '}
                  at the {baseC.toFixed(1)}°C base.
                </div>
                <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--glass-brd)' }}>
                      <th style={{ padding: '4px 8px' }}>Date</th>
                      <th style={{ padding: '4px 8px' }}>Avg °C</th>
                      <th style={{ padding: '4px 8px' }}>Day GDD</th>
                      <th style={{ padding: '4px 8px' }}>Running</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((r) => (
                      <tr key={r.date} style={{ borderBottom: '1px solid var(--glass-brd)' }}>
                        <td style={{ padding: '4px 8px' }}>{r.date}</td>
                        <td style={{ padding: '4px 8px' }}>
                          {r.avgC != null ? r.avgC.toFixed(1) : '—'}
                        </td>
                        <td style={{ padding: '4px 8px' }}>
                          {r.gdd != null ? r.gdd.toFixed(1) : '—'}
                        </td>
                        <td style={{ padding: '4px 8px' }}>{r.runningTotal.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Note>
                  Reference thresholds (warm-season base 50°F / 10°C): peas mature ≈ 800 GDD°F,
                  sweet corn ≈ 2,000, tomatoes ≈ 1,400. Source: most extension publications use
                  these. For full-season totals, retest weekly.
                </Note>
              </>
            )}
          </ResultPanel>
        </>
      )}
    </div>
  );
}

// ----- Shared little UI atoms ----------------------------------------

function ResultPanel({ children }) {
  return (
    <div
      style={{
        marginTop: 16,
        padding: '14px 16px',
        background: 'color-mix(in oklab, var(--green) 14%, var(--glass-bg-2))',
        border: '1px solid var(--glass-brd)',
        borderRadius: 8,
      }}
    >
      {children}
    </div>
  );
}

function Note({ children, kind }) {
  const bg = kind === 'warn' ? 'color-mix(in oklab, var(--gold) 16%, var(--glass-bg-2))' : 'transparent';
  const border = kind === 'warn' ? 'var(--gold)' : 'transparent';
  return (
    <div
      style={{
        marginTop: 10,
        fontSize: 11,
        color: 'var(--text-muted)',
        padding: kind === 'warn' ? '8px 10px' : '0',
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 6,
      }}
    >
      {children}
    </div>
  );
}

// ----- The Tools page itself -----------------------------------------

const TABS = [
  { id: 'fertilizer', label: 'Fertilizer' },
  { id: 'soil-volume', label: 'Compost / Mulch / Soil volume' },
  { id: 'ph', label: 'pH adjuster' },
  { id: 'spacing', label: 'Plant spacing → quantity' },
  { id: 'watering', label: 'Watering (weather-aware)' },
  { id: 'gdd', label: 'Growing-degree days' },
];

function ToolsView() {
  const { system } = useUnits();
  // One units state shared by every calculator on the page, defaulting
  // from the gardener's global preference but overridable here.
  const [units, setUnits] = useState(system === 'metric' ? 'metric' : 'imperial');
  const [activeTab, setActiveTab] = useState('fertilizer');

  // Pull gardens (for beds and soil tests) and the plant catalog once,
  // then pass down to whichever calculator needs them.
  const [gardens, setGardens] = useState([]);
  const [plants, setPlants] = useState([]);
  useEffect(() => {
    fetch(`${API}/api/gardens`)
      .then((r) => r.json())
      .then(setGardens)
      .catch(() => {});
    fetch(`${API}/api/plants`)
      .then((r) => r.json())
      .then(setPlants)
      .catch(() => {});
  }, []);

  // Flatten every bed across every garden into one list for the picker.
  const allBeds = gardens.flatMap((g) =>
    g.beds.map((b) => ({
      id: b.id,
      label: `${g.name} — ${b.name}`,
      lengthCm: b.lengthCm,
      widthCm: b.widthCm,
    }))
  );

  return (
    <div>
      <h2>Garden tools</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: -6 }}>
        Quick calculators for planning work. More to come — watering, growing-degree days, and
        succession sowing — once we wire weather data in (Phase 9).
      </p>

      {/* Calculator tab bar. */}
      <div style={{ margin: '12px 0', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            disabled={activeTab === t.id}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Units toggle — shared across every calculator below. */}
      <div style={{ marginBottom: 14 }}>
        <label>
          Units:{' '}
          <select value={units} onChange={(e) => setUnits(e.target.value)}>
            <option value="metric">Metric (m, cm, g/kg)</option>
            <option value="imperial">Imperial (ft, in, oz/lb)</option>
          </select>
        </label>
      </div>

      {activeTab === 'fertilizer' && (
        <FertilizerCalculator allBeds={allBeds} units={units} />
      )}
      {activeTab === 'soil-volume' && (
        <SoilVolumeCalculator allBeds={allBeds} units={units} />
      )}
      {activeTab === 'ph' && (
        <PhAdjusterCalculator allBeds={allBeds} gardens={gardens} units={units} />
      )}
      {activeTab === 'spacing' && (
        <SpacingCalculator allBeds={allBeds} plants={plants} units={units} />
      )}
      {activeTab === 'watering' && (
        <WateringCalculator allBeds={allBeds} gardens={gardens} units={units} />
      )}
      {activeTab === 'gdd' && <GddCalculator gardens={gardens} units={units} />}
    </div>
  );
}

export default ToolsView;
