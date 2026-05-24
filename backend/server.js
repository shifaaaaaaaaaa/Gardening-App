const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3001;

app.use(cors());

app.get('/', (req, res) => {
  res.send('Hello from the Garden Planner backend!');
});

app.get('/api/hello', (req, res) => {
  res.json({ message: 'Hello from the Garden Planner backend!' });
});

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});