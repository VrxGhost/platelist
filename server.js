const express = require('express');
const pool = require('./db/pool');
const { z } = require('zod'); 
const bcrypt = require('bcrypt');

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
const signupRules = z.object({
  username: z.string().trim().toLowerCase().min(3, 'Username must be at least 3 characters').max(20, 'Username must be at most 20 characters'),
  password: z.string().min(8, 'password is too short').max(72,'password must be at most 72 characters'),//limit is 72 because bcrypt ignores anything after 72 bytes
  email: z.email('Enter a valid email').toLowerCase(),
});
app.post('/signup', async (req, res) => {
  const result = signupRules.safeParse(req.body);

  if(!result.success) {
    return res.status(400).json(result.error.issues);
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
    return res.status(409).json({ error: 'This username is already taken!' });
  }
  if (err.constraint === 'users_email_key') {
    return res.status(409).json({ error: 'This email is already used!' });//someone already signed up with this email or username
  }
  throw err;
}
});


const port = process.env.PORT || 3000;//checks if some port is given or not if not then use 3000
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
