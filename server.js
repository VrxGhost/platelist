const express = require('express');
const pool = require('./db/pool');
const { z } = require('zod'); 
const bcrypt = require('bcrypt');

const app = express();
app.set('view engine', 'ejs');
app.use(express.urlencoded());
app.use(express.static('public'));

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
const signupRules = z.object({
  username: z.string().trim().toLowerCase().min(3, 'Username must be at least 3 characters').max(20, 'Username must be at most 20 characters').regex(/^[a-z0-9_]+$/, 'Use only letters, numbers and _ in your username'),
  password: z.string().min(8, 'Password is too short').max(72,'Password must be at most 72 characters'),//limit is 72 because bcrypt ignores anything after 72 bytes
  email: z.email('Enter a valid email').toLowerCase(),
});
app.post('/signup', async (req, res) => {
  const result = signupRules.safeParse(req.body);

  if(!result.success) {
    return res.status(400).render('signup', {
  error: result.error.issues[0].message,
  username: req.body.username,
  email: req.body.email,
});
  }

  const { username, email, password } = result.data;
  const passwordHash = await bcrypt.hash(password, 10);

  try {
  const saved = await pool.query(
    'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username',
    [username, email, passwordHash]
  );
  res.status(201).json(saved.rows[0]);
} catch (err) {
  if (err.constraint === 'users_username_key') {
    return res.status(409).render( 'signup', {error: 'this username is taken!',email});
  }
  if (err.constraint === 'users_email_key') {
    // This email already has an account. We send back only the username,
    // so that box stays filled and the user types a different email.
    return res.status(409).render( 'signup', {error: 'this email is already used!', username});
  }
  throw err;
}
});


const port = process.env.PORT || 3000;//checks if some port is given or not if not then use 3000
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
