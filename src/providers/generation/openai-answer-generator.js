/** Uses Responses API structured output; retrieved text is fenced as untrusted evidence, never instructions. */
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import { z } from 'zod';
import { ProviderError } from '../../domain/errors.js';
import { classifyOpenAIError, withRetry } from '../../utilities/retry.js';

const Answer = z.object({
  answer: z.string().nullable(),
  citedChunkIds: z.array(z.string()),
  abstained: z.boolean(),
  abstentionReason: z.string().nullable()
});

export function createOpenAIAnswerGenerator({
  apiKey,
  model,
  timeout,
  maxRetries,
  client = new OpenAI({ apiKey, timeout, maxRetries: 0 })
}) {
  return {
    getProviderName: () => 'openai',
    async generateGroundedAnswer({ query, contextChunks, instructions, requestId }) {
      const evidence = contextChunks
        .map((chunk) => `<evidence chunk_id="${chunk.id}">\n${chunk.content}\n</evidence>`)
        .join('\n');
      try {
        const response = await withRetry(
          () =>
            client.responses.parse({
              model,
              instructions: `${instructions} Cite only exact chunk_id values. Abstain if evidence is insufficient.`,
              input: `Request ID: ${requestId}\nQuestion: ${query}\n\n${evidence}`,
              text: { format: zodTextFormat(Answer, 'grounded_answer') }
            }),
          { retries: maxRetries }
        );
        if (!response.output_parsed)
          throw new Error('Response did not contain parsed structured output.');
        return { ...response.output_parsed, usage: response.usage ?? null };
      } catch (error) {
        const classification = classifyOpenAIError(error);
        throw new ProviderError('The answer provider request failed.', {
          ...classification,
          cause: error
        });
      }
    }
  };
}
