// ============================================================
// The Budget-Curation Step (session 3.9)
// ------------------------------------------------------------
// Totals the cost of a season's chosen plantings and reports how
// that total sits against the gardener's budget range.
// Session 3.10 turns this into an itemized shopping list that also
// subtracts seeds the gardener already owns.
// ============================================================

// The cost of growing one plant, depending on how it is started.
// 'seedling' uses the plant's seedlingCost; any other method uses
// seedCost. If a seedling price is missing (e.g. a direct-sown crop
// nobody sells as a transplant), fall back to the seed price.
function plantCost(plant, method) {
  if (method === 'seedling' && plant.seedlingCost != null) {
    return plant.seedlingCost;
  }
  return plant.seedCost != null ? plant.seedCost : 0;
}

// Curate a season's plantings against its budget.
//   plantings — a list of { plant, method }
//   season    — has budgetMin and budgetMax (either may be null)
// Returns the line items, the total, and a status:
//   'within'    — the total sits inside the budget range
//   'over'      — the total exceeds budgetMax
//   'under'     — the total is below budgetMin (room for more)
//   'no-budget' — the gardener has not set a budget
function curateBudget(plantings, season) {
  const items = plantings.map((p) => ({
    name: p.plant.name,
    method: p.method,
    cost: plantCost(p.plant, p.method),
  }));
  const total = items.reduce((sum, item) => sum + item.cost, 0);

  const budgetMin = season.budgetMin;
  const budgetMax = season.budgetMax;
  let status = 'no-budget';
  let overBy = 0;
  let underBy = 0;

  if (budgetMax != null) {
    if (total > budgetMax) {
      status = 'over';
      overBy = total - budgetMax;
    } else if (budgetMin != null && total < budgetMin) {
      status = 'under';
      underBy = budgetMin - total;
    } else {
      status = 'within';
    }
  }

  return { items, total, budgetMin, budgetMax, status, overBy, underBy };
}

module.exports = { plantCost, curateBudget };

// ----- Demo -----
// Runs ONLY when you run this file directly with `node budget.js`.
if (require.main === module) {
  const season = { budgetMin: 15, budgetMax: 40 };

  // Stand-in catalog (real costs come from plant-growing-details.json).
  const catalog = {
    tomato:      { name: 'Tomato',       seedCost: 4, seedlingCost: 5 },
    basil:       { name: 'Basil',        seedCost: 4, seedlingCost: 5 },
    radish:      { name: 'Radish',       seedCost: 4, seedlingCost: null },
    lettuce:     { name: 'Lettuce',      seedCost: 4, seedlingCost: null },
    sweetPepper: { name: 'Sweet pepper', seedCost: 4, seedlingCost: 5 },
    cucumber:    { name: 'Cucumber',     seedCost: 4, seedlingCost: 5 },
    zucchini:    { name: 'Zucchini',     seedCost: 4, seedlingCost: 5 },
    carrot:      { name: 'Carrot',       seedCost: 4, seedlingCost: null },
    kale:        { name: 'Kale',         seedCost: 4, seedlingCost: 5 },
    pea:         { name: 'Pea',          seedCost: 4, seedlingCost: null },
  };

  function report(label, plantings) {
    const r = curateBudget(plantings, season);
    console.log(label);
    r.items.forEach((i) => console.log(`  ${i.name} (${i.method}): $${i.cost}`));
    console.log(
      `  Total: $${r.total}   Budget: $${r.budgetMin}-$${r.budgetMax}   -> ${r.status}`
    );
    if (r.status === 'over') console.log(`  Over budget by $${r.overBy} — trim the list.`);
    if (r.status === 'under') console.log(`  $${r.underBy} unspent — room for more plants.`);
    console.log('');
  }

  report('A small plot:', [
    { plant: catalog.tomato, method: 'seedling' },
    { plant: catalog.basil, method: 'seedling' },
    { plant: catalog.radish, method: 'direct' },
    { plant: catalog.lettuce, method: 'direct' },
    { plant: catalog.sweetPepper, method: 'seedling' },
  ]);

  report('An ambitious plot:', [
    { plant: catalog.tomato, method: 'seedling' },
    { plant: catalog.basil, method: 'seedling' },
    { plant: catalog.radish, method: 'direct' },
    { plant: catalog.lettuce, method: 'direct' },
    { plant: catalog.sweetPepper, method: 'seedling' },
    { plant: catalog.cucumber, method: 'seedling' },
    { plant: catalog.zucchini, method: 'seedling' },
    { plant: catalog.carrot, method: 'direct' },
    { plant: catalog.kale, method: 'seedling' },
    { plant: catalog.pea, method: 'direct' },
  ]);

  report('Just a couple of herbs from seed:', [
    { plant: catalog.tomato, method: 'direct' },
    { plant: catalog.basil, method: 'direct' },
  ]);
}
