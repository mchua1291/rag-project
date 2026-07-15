/** Exercises pure algorithms with explicit vectors so tests do not depend on hash collisions. */
import { describe, expect, it } from 'vitest';
import { cosineSimilarity } from '../../src/rag/cosine-similarity.js';
import { chunkText } from '../../src/rag/chunk-text.js';
import {
  assembleContext,
  deduplicateCandidates,
  filterCandidates,
  invalidCitationIds,
  rankCandidates
} from '../../src/rag/pipeline-utilities.js';
import { createDocument } from '../../src/domain/document.js';
import { classifyOpenAIError } from '../../src/utilities/retry.js';

describe('RAG algorithms', () => {
  it('calculates known cosine relationships and rejects incompatible/zero vectors', () => {
    expect(cosineSimilarity([1, 0], [1, 0])).toBe(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBe(0);
    expect(() => cosineSimilarity([1], [1, 2])).toThrow(/dimensions/);
    expect(() => cosineSimilarity([0, 0], [1, 0])).toThrow(/zero vector/);
  });
  it('chunks with stable IDs and bounded overlap', () => {
    const first = chunkText({
      documentId: 'd',
      text: 'Alpha sentence. Beta sentence. Gamma sentence.',
      maxCharacters: 20,
      overlapCharacters: 5
    });
    const second = chunkText({
      documentId: 'd',
      text: 'Alpha sentence. Beta sentence. Gamma sentence.',
      maxCharacters: 20,
      overlapCharacters: 5
    });
    expect(first).toEqual(second);
    expect(first.length).toBeGreaterThan(1);
    expect(first.every(({ content }) => content.length <= 20)).toBe(true);
  });
  it('ranks, thresholds, deduplicates, and bounds context', () => {
    const values = [
      { id: 'b', documentId: 'd', content: 'same!', score: 0.8 },
      { id: 'a', documentId: 'd', content: 'same', score: 0.9 },
      { id: 'c', documentId: 'e', content: 'different', score: 0.2 }
    ];
    expect(rankCandidates(values, 2).map(({ id }) => id)).toEqual(['a', 'b']);
    expect(filterCandidates(values, 0.5)).toHaveLength(2);
    expect(deduplicateCandidates(values)).toHaveLength(2);
    expect(assembleContext(values, { maxCharacters: 5, maxChunks: 2 }).characterCount).toBe(5);
  });
  it('validates citations against the supplied context only', () => {
    expect(invalidCitationIds(['known', 'invented'], [{ id: 'known' }])).toEqual(['invented']);
  });
  it('hashes content deterministically', () => {
    expect(createDocument({ id: '1', title: 't', source: 's', content: 'same' }).contentHash).toBe(
      createDocument({ id: '2', title: 't', source: 's', content: 'same' }).contentHash
    );
  });
  it('distinguishes rate limits from exhausted quota and auth', () => {
    expect(classifyOpenAIError({ status: 429 }).retryable).toBe(true);
    expect(classifyOpenAIError({ status: 429, code: 'insufficient_quota' })).toMatchObject({
      code: 'PROVIDER_QUOTA_EXHAUSTED',
      retryable: false
    });
    expect(classifyOpenAIError({ status: 401 }).retryable).toBe(false);
  });
});
