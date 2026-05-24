require('dotenv/config');
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const zones = require('./data/zones.json');

const app = express();
const prisma = new PrismaClient();
const PORT = 3001;

app.use(cors());
app.use(express.json()); // lets the server read JSON sent in POST/PATCH request bodies

// The list fields are stored as JSON text; parse them back into real arrays
function formatPlant(plant) {
  return {
    ...plant,
    taskTypes: plant.taskTypes ? JSON.parse(plant.taskTypes) : [],
    companionGoodWith: plant.companionGoodWith ? JSON.parse(plant.companionGoodWith) : [],
    companionAvoid: plant.companionAvoid ? JSON.parse(plant.companionAvoid) : [],
  };
}

app.get('/', (req, res) => {
  res.send('Hello from the Garden Planner backend!');
});

app.get('/api/hello', (req, res) => {
  res.json({ message: 'Hello from the Garden Planner backend!' });
});

// ----- Plants -----

app.get('/api/plants', async (req, res) => {
  const plants = await prisma.plant.findMany();
  res.json(plants.map(formatPlant));
});

app.get('/api/plants/:id', async (req, res) => {
  const plant = await prisma.plant.findUnique({
    where: { id: req.params.id },
    include: { varieties: true },
  });
  if (!plant) {
    return res.status(404).json({ error: 'Plant not found' });
  }
  res.json(formatPlant(plant));
});

// ----- Hardiness zones -----
// Static reference data, so it is served straight from the JSON file.

app.get('/api/zones', (req, res) => {
  res.json(zones);
});

// ----- Gardens -----

app.get('/api/gardens', async (req, res) => {
  const gardens = await prisma.garden.findMany({
    include: { seasons: true },
    orderBy: { createdAt: 'asc' },
  });
  res.json(gardens);
});

app.get('/api/gardens/:id', async (req, res) => {
  const garden = await prisma.garden.findUnique({
    where: { id: req.params.id },
    include: { seasons: { orderBy: { year: 'desc' } } },
  });
  if (!garden) {
    return res.status(404).json({ error: 'Garden not found' });
  }
  res.json(garden);
});

app.post('/api/gardens', async (req, res) => {
  const { name, context, zone } = req.body;
  if (!name || !context) {
    return res.status(400).json({ error: 'A garden needs a name and a context.' });
  }
  const garden = await prisma.garden.create({
    data: { name, context, zone: zone || null },
  });
  res.status(201).json(garden);
});

app.patch('/api/gardens/:id', async (req, res) => {
  const garden = await prisma.garden.findUnique({ where: { id: req.params.id } });
  if (!garden) {
    return res.status(404).json({ error: 'Garden not found' });
  }
  const { name, context, zone } = req.body;
  const updated = await prisma.garden.update({
    where: { id: garden.id },
    data: {
      name: name ?? garden.name,
      context: context ?? garden.context,
      zone: zone ?? garden.zone,
    },
  });
  res.json(updated);
});

// ----- Seasons -----

app.post('/api/gardens/:id/seasons', async (req, res) => {
  const garden = await prisma.garden.findUnique({ where: { id: req.params.id } });
  if (!garden) {
    return res.status(404).json({ error: 'Garden not found' });
  }
  const { year, lastSpringFrost, firstFallFrost } = req.body;
  if (!year) {
    return res.status(400).json({ error: 'A season needs a year.' });
  }
  const season = await prisma.season.create({
    data: {
      year: Number(year),
      lastSpringFrost: lastSpringFrost || null,
      firstFallFrost: firstFallFrost || null,
      gardenId: garden.id,
    },
  });
  res.status(201).json(season);
});

app.patch('/api/seasons/:id', async (req, res) => {
  const season = await prisma.season.findUnique({ where: { id: req.params.id } });
  if (!season) {
    return res.status(404).json({ error: 'Season not found' });
  }
  const { lastSpringFrost, firstFallFrost } = req.body;
  const updated = await prisma.season.update({
    where: { id: season.id },
    data: {
      lastSpringFrost: lastSpringFrost ?? season.lastSpringFrost,
      firstFallFrost: firstFallFrost ?? season.firstFallFrost,
    },
  });
  res.json(updated);
});

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
