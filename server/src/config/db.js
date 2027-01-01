import fs from 'node:fs';
import pg from 'pg';
import { env } from './env.js';

const read = (file) => fs.readFileSync(new URL(file, import.meta.url), 'utf8');

function poolConfig() {
  const url = new URL(env.databaseUrl);
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  // An sslmode in the URL would override the ssl option below.
  url.searchParams.delete('sslmode');
  return {
    connectionString: url.href,
    // Supabase signs its certificates with its own CA, so Node has to be told to trust it.
    ssl: isLocal ? false : { ca: read('./supabase-ca.crt') },
    max: 5,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 10000,
  };
}

let pool;
function getPool() {
  if (!env.databaseUrl) throw new Error('DATABASE_URL is not set');
  if (!pool) {
    pool = new pg.Pool(poolConfig());
    // Without a listener, a dropped idle connection would crash the process.
    pool.on('error', (err) => console.warn('Database connection dropped:', err.message));
  }
  return pool;
}

export const db = { query: async (text, params) => getPool().query(text, params) };

/** Runs fn(client) in a transaction that only one server instance can be in at a time. */
export async function exclusively(fn) {
  const client = await getPool().connect();
  let failed;
  try {
    await client.query('begin');
    await client.query('select pg_advisory_xact_lock(727001)');
    const result = await fn(client);
    await client.query('commit');
    return result;
  } catch (err) {
    failed = err;
    throw err;
  } finally {
    // After an error the connection is closed, which also rolls the transaction back.
    client.release(failed);
  }
}

/** Connects, creating the tables if this database does not have them yet. */
export async function connectDB() {
  const { rows } = await db.query(`select to_regclass('public.rate_hits') is not null as ready`);
  if (!rows[0].ready) {
    await exclusively((client) => client.query(read('./schema.sql')));
    console.log('Created database tables');
  }
  console.log('Database connected');
}

export async function disconnectDB() {
  await pool?.end();
  pool = undefined;
}
