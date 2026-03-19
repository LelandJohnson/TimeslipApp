const sql = require('mssql');

const config = {
  server: process.env.DB_SERVER || 'localhost',
  database: process.env.DB_NAME || 'TimeslipDB',
  authentication: {
    type: 'default',
    options: {
      userName: process.env.DB_USER || 'sa',
      password: process.env.DB_PASSWORD || 'YourPassword123!'
    }
  },
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_CERT === 'true' || true,
    connectionTimeout: 30000,
    requestTimeout: 30000
  }
};

let pool = null;

async function initializeDatabase() {
  try {
    pool = new sql.ConnectionPool(config);
    await pool.connect();
    console.log('Database connection pool initialized successfully');
    return pool;
  } catch (err) {
    console.error('Database connection error:', err);
    process.exit(1);
  }
}

function getPool() {
  if (!pool) {
    throw new Error('Database pool not initialized');
  }
  return pool;
}

async function closeDatabase() {
  if (pool) {
    await pool.close();
    pool = null;
  }
}

module.exports = {
  initializeDatabase,
  getPool,
  closeDatabase,
  sql
};
