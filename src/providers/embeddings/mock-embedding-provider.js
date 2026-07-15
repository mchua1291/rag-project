/** Supplies deterministic lexical hash vectors for teaching mechanics; it cannot understand arbitrary synonyms. */
import { ValidationError } from '../../domain/errors.js';

/** @param {{dimensions?:number}} options */
export function createMockEmbeddingProvider({ dimensions = 256 } = {}) {
  function embedText(text) {
    if (typeof text !== 'string' || !text.trim())
      throw new ValidationError('Embedding input must be non-empty text.');
    const vector = Array(dimensions).fill(0);
    const terms = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
    for (const term of terms) {
      let hash = 2166136261;
      for (const character of term) {
        hash ^= character.codePointAt(0);
        hash = Math.imul(hash, 16777619);
      }
      vector[(hash >>> 0) % dimensions] += 1;
    }
    const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value ** 2, 0));
    return vector.map((value) => value / magnitude);
  }
  return {
    embedText: async (text) => embedText(text),
    embedMany: async (texts) => Promise.all(texts.map(embedText)),
    getDimensions: () => dimensions,
    getProviderName: () => 'mock'
  };
}
