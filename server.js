const express = require('express');
const pool = require('./db/pool');

const app = express();
app.set('view engine', 'ejs');
app.use(express.urlencoded());

app.get('/', (req, res) => {
  res.send('Platelist is running');
});

app.get('/test-db', async (req,res) => {
  const result = await pool.query('SELECT now()');
  res.json(result.rows[0]);
});

app.get('/signup',(req,res) => {
  res.render('signup');
})

app.post('/signup', (req, res) => {
  res.json({ username: req.body.username, email: req.body.email });
});


const port = process.env.PORT || 3000;//checks if some port is given or not if not then use 3000
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
