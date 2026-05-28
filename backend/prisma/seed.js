require('dotenv/config');
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const dataDir = path.join(__dirname, '..', 'data');

function load(file) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));
}

async function main() {
  const plants = load('plants.json');
  const varieties = load('varieties.json');
  const mapById = (arr) => Object.fromEntries(arr.map((x) => [x.plantId, x]));
  const classMap = mapById(load('plant-classification.json'));
  const growMap = mapById(load('plant-growing-details.json'));
  const compMap = mapById(load('companions.json'));
  const ecoMap = mapById(load('plant-ecology.json'));
  // Care tips have a different shape: per-type defaults + per-plant overrides.
  // Both are objects of {text, sources[]} keyed by type or plant id (with
  // null allowed when we couldn't find an authoritative source).
  const careTipsFile = load('plant-care-tips.json');
  function careTipsFor(plant) {
    const override = careTipsFile.overrides?.[plant.id];
    if (override) return override;
    const fallback = careTipsFile.defaults?.[plant.type];
    if (fallback) return fallback;
    return null;
  }

  // Pest/disease entries can be wiped safely — nothing user-owned points
  // at them. Plants and varieties are reseeded with `upsert` instead of
  // delete-then-create so existing gardens, plantings, placements, tasks,
  // and journal entries that reference a plant id are preserved.
  await prisma.pestDisease.deleteMany();

  for (const p of plants) {
    const cls = classMap[p.id] || {};
    const grow = growMap[p.id] || {};
    const comp = compMap[p.id] || {};
    const eco = ecoMap[p.id] || {};
    const tips = careTipsFor(p);
    const data = {
      id: p.id,
      name: p.name,
      category: p.category,
      type: p.type,
      frostTolerance: p.frostTolerance,
      startMethod: p.startMethod,
      startIndoorsWeeksBeforeLastFrost: p.startIndoorsWeeksBeforeLastFrost,
      transplantWeeksFromLastFrost: p.transplantWeeksFromLastFrost,
      directSowWeeksFromLastFrost: p.directSowWeeksFromLastFrost,
      daysToMaturityMin: p.daysToMaturity ? p.daysToMaturity.min : null,
      daysToMaturityMax: p.daysToMaturity ? p.daysToMaturity.max : null,
      spacingCmMin: p.spacingCm.min,
      spacingCmMax: p.spacingCm.max,
      sun: p.sun,
      succession: p.succession,
      successionIntervalDays: p.successionIntervalDays,
      notes: p.notes,
      family: cls.family || null,
      taskTypes: cls.taskTypes ? JSON.stringify(cls.taskTypes) : null,
      seedCost: grow.seedCost ?? null,
      seedlingCost: grow.seedlingCost ?? null,
      spaceFootprint: grow.spaceFootprint || null,
      companionGoodWith: comp.goodWith ? JSON.stringify(comp.goodWith) : null,
      companionAvoid: comp.avoid ? JSON.stringify(comp.avoid) : null,
      native: eco.native || false,
      pollinatorValue: eco.pollinatorValue || null,
      // Care tips are stored as plain text; their citations as JSON-text.
      careTips: tips ? tips.text : null,
      careTipsSources: tips ? JSON.stringify(tips.sources || []) : null,
    };
    // `id` is omitted from the update payload — it's the key we look up by.
    const { id: _omit, ...updateData } = data;
    await prisma.plant.upsert({
      where: { id: p.id },
      create: data,
      update: updateData,
    });
  }

  for (const v of varieties) {
    const data = {
      id: v.id,
      name: v.name,
      daysToMaturity: v.daysToMaturity,
      traits: v.traits,
      notes: v.notes,
      plantId: v.plantId,
    };
    const { id: _omit, ...updateData } = data;
    await prisma.variety.upsert({
      where: { id: v.id },
      create: data,
      update: updateData,
    });
  }

  // Pest & disease reference entries (session 1.15). Hosts are connected
  // by id — only hosts that actually exist in plants.json are kept; the
  // curation agent already filtered, but we filter again as a guard.
  const pestDiseases = load('pest-diseases.json');
  const validPlantIds = new Set(plants.map((p) => p.id));
  for (const pd of pestDiseases) {
    const hostIds = (pd.hosts || []).filter((h) => validPlantIds.has(h));
    await prisma.pestDisease.create({
      data: {
        id: pd.id,
        name: pd.name,
        kind: pd.kind,
        scientificName: pd.scientificName || null,
        symptoms: pd.symptoms,
        organicTreatment: pd.organicTreatment,
        prevention: pd.prevention,
        severity: pd.severity,
        sources: pd.sources ? JSON.stringify(pd.sources) : null,
        hosts: { connect: hostIds.map((id) => ({ id })) },
      },
    });
  }

  console.log(
    `Seeded ${await prisma.plant.count()} plants, ${await prisma.variety.count()} varieties, ${await prisma.pestDisease.count()} pest/disease entries.`
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    return prisma.$disconnect().finally(() => process.exit(1));
  });