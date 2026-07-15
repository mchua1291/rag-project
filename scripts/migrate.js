/** Applies ordered SQL migrations for an explicitly configured PostgreSQL database; it performs no resets. */
import fs from 'node:fs/promises';
import pg from 'pg';
import { loadEnvironment } from '../src/config/environment.js';
const { Client } = pg;
const config = loadEnvironment({ ...process.env, VECTOR_STORE: 'pgvector' });
const client = new Client({ connectionString: config.DATABASE_URL });
await client.connect();
try {
  const sql = await fs.readFile(
    new URL('../migrations/001-initialize.sql', import.meta.url),
    'utf8'
  );
  await client.query(sql);
  console.log('Database migration completed.');
} finally {
  await client.end();
}
