/** Stores document chunks and exact vectors in process memory; state intentionally disappears on restart. */
import { cosineSimilarity } from '../rag/cosine-similarity.js';
import { VectorDimensionError } from '../domain/errors.js';
import { rankCandidates } from '../rag/pipeline-utilities.js';

export function createInMemoryVectorStore({ dimensions }) {
  const records = new Map();
  return {
    getStoreName: () => 'inmemory',
    async upsertMany(items) {
      for (const item of items) {
        if (item.vector.length !== dimensions)
          throw new VectorDimensionError(dimensions, item.vector.length);
        records.set(item.id, structuredClone(item));
      }
    },
    async search(vector, topK) {
      if (vector.length !== dimensions) throw new VectorDimensionError(dimensions, vector.length);
      return rankCandidates(
        [...records.values()].map((item) => ({
          ...structuredClone(item),
          score: cosineSimilarity(vector, item.vector),
          vector: undefined
        })),
        topK
      );
    },
    async deleteByDocumentId(documentId) {
      let count = 0;
      for (const [id, item] of records)
        if (item.documentId === documentId) {
          records.delete(id);
          count += 1;
        }
      return count;
    },
    async count() {
      return records.size;
    },
    async close() {}
  };
}
