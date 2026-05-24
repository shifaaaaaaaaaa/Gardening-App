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

  // Clear existing rows so this script can be re-run safely
  await prisma.variety.deleteMany();
  await prisma.plant.deleteMany();

  for (const p of plants) {
    const cls = classMap[p.id] || {};
    const grow = growMap[p.id] || {};
    const comp = compMap[p.id] || {};
    const eco = ecoMap[p.id] || {};
    await prisma.plant.create({
      data: {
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
      },
    });
  }

  for (const v of varieties) {
    await prisma.variety.create({
      data: {
        id: v.id,
        name: v.name,
        daysToMaturity: v.daysToMaturity,
        traits: v.traits,
        notes: v.notes,
        plantId: v.plantId,
      },
    });
  }

  console.log(
    `Seeded ${await prisma.plant.count()} plants and ${await prisma.variety.count()} varieties.`
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    return prisma.$disconnect().finally(() => process.exit(1));
  });