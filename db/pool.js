const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('error', (err) => {
  console.error('Database connection lost:', err.message);//when connection cuts it chceks that 
});

module.exports = pool;
