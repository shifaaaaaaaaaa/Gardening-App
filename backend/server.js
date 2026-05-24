require('dotenv/config');
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();
const PORT = 3001;

app.use(cors());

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

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});