const express = require('express');
const pool = require('./db/pool');

const app = express();

app.get('/', (req, res) => {
  res.send('Platelist is running');
});

app.get('/test-db', async (req,res) => {
  const result = await pool.query('SELECT now()');
  res.json(result.rows[0]);
});
const port = process.env.PORT || 3000;//checks if some port is given or not if not then use 3000
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
