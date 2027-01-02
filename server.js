const express = require('express');
const pool = require('./db/pool');
const { z } = require('zod'); 
const bcrypt = require('bcrypt');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);
const { rateLimit } = require('express-rate-limit');


const app = express();
app.set('view engine', 'ejs');
app.use(express.urlencoded());
app.use(express.static('public'));

app.use(session({
  store: new PgSession({ pool: pool }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
}));

// runs before routes that need a logged-in user
function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  next();
}

app.get('/', async (req, res) => {
  let user; // stays empty if nobody is logged in

  if (req.session.userId) {
    const found = await pool.query(
      'SELECT id, username FROM users WHERE id = $1',
      [req.session.userId]
    );
    user = found.rows[0];
  }

  res.render('home', { user });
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
app.post('/signup', async (req, res,next) => {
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
  req.session.regenerate((err) => {
    if (err) return next(err);
  req.session.userId = saved.rows[0].id;
  res.redirect('/');
  });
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
const loginRules = z.object({
  username: z.string().trim().toLowerCase(),
  password: z.string().min(1, 'Enter your password'),
});

app.get('/login', (req, res) => {
  res.render('login');
});

const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,      // 15 minutes, in milliseconds
  limit: 5,                 // how many tries
  skipSuccessfulRequests: true,  // count only failed tries
  handler: (req, res) => {
    return res.status(429).render( 'login', {error: 'please wait for sometime before you try again'});
  },
});

app.post('/login', loginLimit, async (req, res, next) => {
  const result2 = loginRules.safeParse(req.body);
  if (!result2.success) {
    return res.status(400).render('login', {
      error: result2.error.issues[0].message,
      username: req.body.username,
    });
  }

  const { username, password } = result2.data;
  const found = await pool.query(
    'SELECT id, username, password_hash FROM users WHERE username = $1',
    [username]
  );
  const user = found.rows[0];

  if (!user) {
    return res.status(401).render('login', { error: 'Wrong username or password', username });
  }

  const paswordIsRight = await bcrypt.compare(password, user.password_hash);
  if (!paswordIsRight) {
    return res.status(401).render('login', { error: 'Wrong username or password', username });
  }

  req.session.regenerate((err) => {
    if (err) return next(err);

    req.session.userId = user.id;
    res.redirect('/');
  });
});


app.post('/logout', (req, res, next) => {
  // destroy deletes the row in the session table, then runs this function
  req.session.destroy((err) => {
    if (err) return next(err);

    res.clearCookie('connect.sid');
    res.redirect('/');
  });
});

const listRules = z.object({
  title: z.string().trim().min(10, 'The title is too short').max(250, 'Maximum length of title is reached'),
  description: z.string().trim().max(1500, 'maximum description length is reached').optional(),
});

app.get('/lists/new', requireLogin, (req, res) => {
  res.render('new-list');
});

const idRule = z.coerce.number().int().positive().max(2147483647);

app.get('/lists/:id', async (req, res) => {
  const id = idRule.safeParse(req.params.id);

  if (!id.success) {
    return res.status(404).send('List not found');
  }

  const found = await pool.query(
    `SELECT lists.id, lists.title, lists.description, users.username
     FROM lists
     JOIN users ON users.id = lists.user_id
     WHERE lists.id = $1`,
    [id.data]
  );
  const list = found.rows[0];

  if (!list) {
    return res.status(404).send('List not found');
  }

  res.render('list',{list});
});

app.post('/lists', requireLogin, async (req, res) => {
  const result = listRules.safeParse(req.body);

  if (!result.success) {
return res.status(400).render('new-list', {
  error: result.error.issues[0].message,
  title: req.body.title,
  description: req.body.description,
});  }

  const { title, description } = result.data;

  const saved = await pool.query(
    'INSERT INTO lists (user_id, title, description) VALUES ($1, $2, $3) RETURNING id',
    [req.session.userId, title, description || null]
  );

  res.redirect('/lists/' + saved.rows[0].id);
});

app.post('/lists/:id/delete', requireLogin, async (req, res) => {
  const id = idRule.safeParse(req.params.id);

  if (!id.success) {
    return res.status(404).send('List not found');
  }

  const deleted = await pool.query(
    'DELETE FROM lists WHERE id = $1 AND user_id = $2',
    [id.data, req.session.userId]
  );

  if (deleted.rowCount === 0) {
    return res.status(404).send('List not found');
  }

  res.redirect('/');
});

const port = process.env.PORT || 3000;//checks if some port is given or not if not then use 3000
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
