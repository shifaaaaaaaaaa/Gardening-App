// Rough per-plant seasonal yield estimates (kg), drawn from cooperative-
// extension averages. Used by "grow what you eat" (feature 36) and, later,
// yield forecasting (feature 31). These are deliberately approximate — real
// yield swings with variety, soil, and weather — so the UI always says "≈".

const NAME_YIELD = [
  [/sweet ?potato|yam/, 1.0], [/potato/, 0.9],
  [/tomato/, 4.0], [/pepper|capsicum/, 1.0], [/chil|chile|jalap/, 0.5],
  [/cucumber|gherkin/, 3.0], [/zucchini|courgette/, 3.5], [/squash|pumpkin|gourd|marrow/, 4.0],
  [/eggplant|aubergine/, 1.5], [/okra/, 0.5], [/tomatillo/, 1.5],
  [/bean/, 0.35], [/\bpea/, 0.2], [/lentil|chickpea/, 0.15],
  [/lettuce/, 0.4], [/spinach|chard|arugula|endive/, 0.25], [/kale|collard|mustard/, 0.7],
  [/cabbage/, 1.2], [/broccoli|cauliflower|romanesco/, 0.5], [/brussels/, 0.6], [/bok ?choy/, 0.4],
  [/carrot/, 0.1], [/beet|turnip|parsnip|rutabaga|radish/, 0.1],
  [/onion|shallot/, 0.15], [/garlic/, 0.06], [/leek/, 0.25], [/celery/, 0.6],
  [/corn|maize/, 0.4],
  [/strawberr/, 0.3], [/melon|watermelon|cantaloupe/, 4.0],
];

// Category / type fallbacks when the name doesn't match.
const TYPE_YIELD = { leafy: 0.4, root: 0.1, fruiting: 1.5, brassica: 0.6, legume: 0.3, allium: 0.15 };

// Estimated kg per plant over a season. Returns null when we don't estimate a
// yield (e.g. flowers, or herbs grown for snipping rather than weight).
export function estimatedYieldKgPerPlant(plant) {
  if (!plant) return null;
  const n = (plant.name || '').toLowerCase();
  for (const [re, kg] of NAME_YIELD) if (re.test(n)) return kg;
  if (plant.category === 'vegetable') return TYPE_YIELD[plant.type] || 0.5;
  return null; // flowers, herbs — no weight-based yield estimate
}

// How many plants to grow to cover a household's appetite.
//   servingsPerWeek — servings the household eats per week (~100 g each)
//   weeks           — how many weeks of harvest they want
// Returns { plants, totalKg, perPlantKg } or null when no estimate exists.
const SERVING_KG = 0.1; // ~100 g per veg serving
export function growToEat(plant, servingsPerWeek, weeks) {
  const perPlantKg = estimatedYieldKgPerPlant(plant);
  if (!perPlantKg) return null;
  const totalKg = Math.max(0, servingsPerWeek) * Math.max(0, weeks) * SERVING_KG;
  const plants = totalKg > 0 ? Math.max(1, Math.ceil(totalKg / perPlantKg)) : 0;
  return { plants, totalKg, perPlantKg };
}

// Rough retail produce price per kg (USD), for the harvest-value forecast.
// Only meaningful for crops we estimate a yield for.
const NAME_PRICE = [
  [/strawberr|blueberr|raspberr/, 12], [/garlic/, 14], [/asparagus/, 11],
  [/tomato/, 5], [/pepper|capsicum|chil|jalap/, 8], [/eggplant/, 6],
  [/melon|watermelon|cantaloupe|pumpkin|squash|gourd/, 2.5],
  [/potato|carrot|beet|turnip|parsnip|radish|onion|leek/, 3],
];
const TYPE_PRICE = { leafy: 7, fruiting: 6, root: 3, brassica: 5, legume: 7, allium: 4 };
export function estimatedPricePerKg(plant) {
  if (!plant || estimatedYieldKgPerPlant(plant) == null) return null;
  const n = (plant.name || '').toLowerCase();
  for (const [re, p] of NAME_PRICE) if (re.test(n)) return p;
  return TYPE_PRICE[plant.type] || 5;
}

// Display a kg figure in the gardener's units.
export function formatWeight(kg, system) {
  if (kg == null) return '—';
  if (system === 'imperial') return `${(kg * 2.2046).toFixed(1)} lb`;
  return `${kg.toFixed(kg < 1 ? 2 : 1)} kg`;
}
