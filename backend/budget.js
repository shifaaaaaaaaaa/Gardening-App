// ============================================================
// The Budget Engine
// ------------------------------------------------------------
//   Session 3.9  — budget-curation: total cost vs. budget range
//   Session 3.10 — running cost estimate + shopping list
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

// Judge a total against a season's budget range.
// Returns { status, overBy, underBy }:
//   'within'    — the total sits inside the budget range
//   'over'      — the total exceeds budgetMax
//   'under'     — the total is below budgetMin (room for more)
//   'no-budget' — the gardener has not set a budget
function judgeBudget(total, season) {
  const budgetMin = season.budgetMin;
  const budgetMax = season.budgetMax;
  if (budgetMax == null) return { status: 'no-budget', overBy: 0, underBy: 0 };
  if (total > budgetMax) {
    return { status: 'over', overBy: total - budgetMax, underBy: 0 };
  }
  if (budgetMin != null && total < budgetMin) {
    return { status: 'under', overBy: 0, underBy: budgetMin - total };
  }
  return { status: 'within', overBy: 0, underBy: 0 };
}

// ----- Session 3.9: budget curation -----
// Total the cost of every chosen planting and judge it against the
// budget. `plantings` is a list of { plant, method }.
function curateBudget(plantings, season) {
  const items = plantings.map((p) => ({
    name: p.plant.name,
    method: p.method,
    cost: plantCost(p.plant, p.method),
  }));
  const total = items.reduce((sum, item) => sum + item.cost, 0);
  const judged = judgeBudget(total, season);
  return { items, total, budgetMin: season.budgetMin, budgetMax: season.budgetMax, ...judged };
}

// ----- Session 3.10: the shopping list -----
// The running cost estimate is the cost of what the gardener still
// needs to BUY — which is the curated list minus seeds they already
// own. `seedInventory` is the garden's seed-inventory entries from
// Phase 2 (each has a plantId).
//
// Owned seed only helps when sowing from seed: if the gardener chose
// to buy a seedling, owning the seed doesn't remove that purchase.
function buildShoppingList(plantings, season, seedInventory = []) {
  const ownedPlantIds = new Set(seedInventory.map((entry) => entry.plantId));

  const toBuy = [];
  const alreadyHave = [];

  plantings.forEach((p) => {
    const coveredBySeed =
      p.method !== 'seedling' && ownedPlantIds.has(p.plant.id);
    if (coveredBySeed) {
      alreadyHave.push({ name: p.plant.name, method: p.method });
    } else {
      toBuy.push({
        name: p.plant.name,
        method: p.method,
        cost: plantCost(p.plant, p.method),
      });
    }
  });

  // The "running cost estimate" — what the gardener will actually spend.
  const buyTotal = toBuy.reduce((sum, item) => sum + item.cost, 0);
  const judged = judgeBudget(buyTotal, season);

  return {
    toBuy,
    alreadyHave,
    buyTotal,
    budgetMin: season.budgetMin,
    budgetMax: season.budgetMax,
    ...judged,
  };
}

module.exports = { plantCost, judgeBudget, curateBudget, buildShoppingList };

// ----- Demo -----
// Runs ONLY when you run this file directly with `node budget.js`.
if (require.main === module) {
  const season = { budgetMin: 15, budgetMax: 40 };

  // Stand-in catalog (real costs come from plant-growing-details.json).
  const catalog = {
    tomato:      { id: 'tomato',       name: 'Tomato',       seedCost: 4, seedlingCost: 5 },
    basil:       { id: 'basil',        name: 'Basil',        seedCost: 4, seedlingCost: 5 },
    radish:      { id: 'radish',       name: 'Radish',       seedCost: 4, seedlingCost: null },
    lettuce:     { id: 'lettuce',      name: 'Lettuce',      seedCost: 4, seedlingCost: null },
    sweetPepper: { id: 'sweet-pepper', name: 'Sweet pepper', seedCost: 4, seedlingCost: 5 },
  };

  const plot = [
    { plant: catalog.tomato, method: 'seedling' },
    { plant: catalog.basil, method: 'seedling' },
    { plant: catalog.radish, method: 'direct' },
    { plant: catalog.lettuce, method: 'direct' },
    { plant: catalog.sweetPepper, method: 'seedling' },
  ];

  // Session 3.9 — curate the whole plot against the budget.
  const curated = curateBudget(plot, season);
  console.log('Budget curation (full cost of the plot):');
  curated.items.forEach((i) => console.log(`  ${i.name} (${i.method}): $${i.cost}`));
  console.log(`  Total: $${curated.total}   Budget: $${curated.budgetMin}-$${curated.budgetMax}   -> ${curated.status}`);
  console.log('');

  // Session 3.10 — the gardener already owns radish and lettuce seed.
  const seedInventory = [{ plantId: 'radish' }, { plantId: 'lettuce' }];
  const list = buildShoppingList(plot, season, seedInventory);

  console.log('Shopping list (what still needs buying):');
  list.toBuy.forEach((i) => console.log(`  BUY  ${i.name} (${i.method}): $${i.cost}`));
  list.alreadyHave.forEach((i) => console.log(`  HAVE ${i.name} — seed already in inventory`));
  console.log(`  Running cost estimate: $${list.buyTotal}   Budget: $${list.budgetMin}-$${list.budgetMax}   -> ${list.status}`);
}
