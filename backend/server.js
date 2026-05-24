const express = require('express');
const app = express();
const PORT = 3001;

app.get('/', (req, res) => {
  res.send('Hello from the Garden Planner backend!');
});

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});