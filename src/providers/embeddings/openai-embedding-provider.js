/** Adapts OpenAI embeddings to the local contract; it validates shape and translates upstream failures. */
import OpenAI from 'openai';
import { ProviderError, VectorDimensionError, ValidationError } from '../../domain/errors.js';
import { classifyOpenAIError, withRetry } from '../../utilities/retry.js';

export function createOpenAIEmbeddingProvider({
  apiKey,
  model,
  dimensions,
  timeout,
  maxRetries,
  client = new OpenAI({ apiKey, timeout, maxRetries: 0 })
}) {
  async function embedMany(texts) {
    if (!texts.length || texts.some((text) => !text?.trim()))
      throw new ValidationError('Embedding inputs must be non-empty text.');
    try {
      const response = await withRetry(
        () => client.embeddings.create({ model, input: texts, dimensions }),
        { retries: maxRetries }
      );
      const vectors = response.data
        .sort((a, b) => a.index - b.index)
        .map(({ embedding }) => embedding);
      for (const vector of vectors)
        if (vector.length !== dimensions) throw new VectorDimensionError(dimensions, vector.length);
      return vectors;
    } catch (error) {
      if (error instanceof VectorDimensionError) throw error;
      const classification = classifyOpenAIError(error);
      throw new ProviderError('The embedding provider request failed.', {
        ...classification,
        cause: error
      });
    }
  }
  return {
    embedMany,
    embedText: async (text) => (await embedMany([text]))[0],
    getDimensions: () => dimensions,
    getProviderName: () => 'openai'
  };
}
