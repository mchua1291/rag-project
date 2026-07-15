/** Optional smoke-test marker: real pgvector tests require DATABASE_URL and are never part of default tests. */
import { describe, it } from 'vitest';
describe.skipIf(!process.env.DATABASE_URL)('pgvector', () => {
  it.todo('runs migrations and persistence checks against the configured disposable database');
});
