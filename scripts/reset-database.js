/** Locally clears sample tables only when explicit confirmation is provided; no destructive HTTP endpoint exists. */
import pg from 'pg';
import { loadEnvironment } from '../src/config/environment.js';
const { Client } = pg;
if (process.env.CONFIRM_DATABASE_RESET !== 'yes')
  throw new Error('Set CONFIRM_DATABASE_RESET=yes to reset local sample tables.');
const config = loadEnvironment({ ...process.env, VECTOR_STORE: 'pgvector' });
const client = new Client({ connectionString: config.DATABASE_URL });
await client.connect();
try {
  await client.query('TRUNCATE chunks, documents');
  console.log('Sample database tables reset.');
} finally {
  await client.end();
}
