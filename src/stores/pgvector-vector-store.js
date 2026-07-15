/** Persists vectors in PostgreSQL/pgvector with parameterized values; migrations own schema creation. */
import pg from 'pg';
import { ProviderError, VectorDimensionError } from '../domain/errors.js';
const { Pool } = pg;
const vectorLiteral = (vector) => `[${vector.join(',')}]`;

export function createPgvectorVectorStore({
  connectionString,
  dimensions,
  pool = new Pool({ connectionString })
}) {
  return {
    getStoreName: () => 'pgvector',
    async upsertMany(items) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        for (const item of items) {
          if (item.vector.length !== dimensions)
            throw new VectorDimensionError(dimensions, item.vector.length);
          await client.query(
            'INSERT INTO chunks (id, document_id, chunk_index, content, title, source, metadata, embedding) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::vector) ON CONFLICT (id) DO UPDATE SET content=EXCLUDED.content, metadata=EXCLUDED.metadata, embedding=EXCLUDED.embedding',
            [
              item.id,
              item.documentId,
              item.index,
              item.content,
              item.title,
              item.source,
              item.metadata,
              vectorLiteral(item.vector)
            ]
          );
        }
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
    async search(vector, topK) {
      if (vector.length !== dimensions) throw new VectorDimensionError(dimensions, vector.length);
      try {
        const result = await pool.query(
          'SELECT id, document_id AS "documentId", chunk_index AS index, content, title, source, metadata, 1 - (embedding <=> $1::vector) AS score FROM chunks ORDER BY embedding <=> $1::vector LIMIT $2',
          [vectorLiteral(vector), topK]
        );
        return result.rows.map((row) => ({ ...row, score: Number(row.score) }));
      } catch (cause) {
        throw new ProviderError('The vector database is unavailable.', {
          code: 'DATABASE_UNAVAILABLE',
          status: 503,
          cause,
          retryable: true
        });
      }
    },
    async deleteByDocumentId(documentId) {
      const result = await pool.query('DELETE FROM chunks WHERE document_id=$1', [documentId]);
      return result.rowCount ?? 0;
    },
    async count() {
      const result = await pool.query('SELECT count(*)::int AS count FROM chunks');
      return result.rows[0].count;
    },
    async close() {
      await pool.end();
    }
  };
}
