const { Pool } = require('pg');
const mongoose = require('mongoose');
const Redis = require('ioredis');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const redis = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 2, retryStrategy: n => Math.min(n * 500, 3000) });

async function connectDatabases() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY, name VARCHAR(120) NOT NULL, email VARCHAR(180) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL, role VARCHAR(20) NOT NULL DEFAULT 'buyer',
      bio TEXT DEFAULT '', skills TEXT[] DEFAULT '{}', created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS projects (
      id SERIAL PRIMARY KEY, owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(180) NOT NULL, description TEXT NOT NULL, category VARCHAR(80) DEFAULT 'Software',
      budget NUMERIC(12,2) DEFAULT 0, status VARCHAR(30) DEFAULT 'open',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS bids (
      id SERIAL PRIMARY KEY, project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
      bidder_id INTEGER REFERENCES users(id) ON DELETE CASCADE, amount NUMERIC(12,2) NOT NULL,
      proposal TEXT NOT NULL, status VARCHAR(30) DEFAULT 'pending', created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(project_id, bidder_id)
    );
    CREATE TABLE IF NOT EXISTS milestones (
      id SERIAL PRIMARY KEY, project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
      title VARCHAR(180) NOT NULL, description TEXT DEFAULT '', amount NUMERIC(12,2) DEFAULT 0,
      status VARCHAR(30) DEFAULT 'pending', created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS squads (
      id SERIAL PRIMARY KEY, name VARCHAR(120) NOT NULL, description TEXT DEFAULT '',
      owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE, created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS squad_members (
      squad_id INTEGER REFERENCES squads(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY(squad_id, user_id)
    );
  `);
  await mongoose.connect(process.env.MONGODB_URI);
  try { await redis.ping(); } catch (e) { console.warn('Redis unavailable; cache/idempotency will be skipped:', e.message); }
  console.log('PostgreSQL, MongoDB connected; Redis checked.');
}
module.exports = { pool, redis, connectDatabases };
