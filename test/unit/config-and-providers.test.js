/** Tests startup validation and deterministic offline adapter behavior without loading real credentials. */
import { describe, expect, it } from 'vitest';
import { loadEnvironment } from '../../src/config/environment.js';
import { createMockEmbeddingProvider } from '../../src/providers/embeddings/mock-embedding-provider.js';
import { createInMemoryVectorStore } from '../../src/stores/in-memory-vector-store.js';

describe('configuration and providers', () => {
  it('defaults to offline providers', () => {
    expect(loadEnvironment({})).toMatchObject({
      AI_PROVIDER: 'mock',
      VECTOR_STORE: 'inmemory',
      RERANKER_PROVIDER: 'mock'
    });
  });
  it('requires OpenAI settings conditionally', () => {
    expect(() => loadEnvironment({ AI_PROVIDER: 'openai' })).toThrow(/configuration/);
  });
  it('rejects invalid overlap', () => {
    expect(() =>
      loadEnvironment({ CHUNK_MAX_CHARACTERS: '100', CHUNK_OVERLAP_CHARACTERS: '100' })
    ).toThrow();
  });
  it('produces deterministic normalized mock vectors', async () => {
    const provider = createMockEmbeddingProvider({ dimensions: 16 });
    const left = await provider.embedText('audience targeting');
    const right = await provider.embedText('audience targeting');
    expect(left).toEqual(right);
    expect(Math.sqrt(left.reduce((sum, value) => sum + value ** 2, 0))).toBeCloseTo(1);
    await expect(provider.embedText('')).rejects.toThrow();
  });
  it('validates vector dimensions', async () => {
    const store = createInMemoryVectorStore({ dimensions: 2 });
    await expect(store.upsertMany([{ id: 'x', documentId: 'd', vector: [1] }])).rejects.toThrow(
      /dimensions/
    );
  });
});
