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

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
