/** Validates process configuration once at startup; it never logs or returns derived secret diagnostics. */
import { z } from 'zod';
import { ConfigurationError } from '../domain/errors.js';

const booleanString = z.enum(['true', 'false']).transform((value) => value === 'true');
const optionalNonempty = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().min(1).optional()
);
const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(0).max(65535).default(3000),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    AI_PROVIDER: z.enum(['mock', 'openai']).default('mock'),
    VECTOR_STORE: z.enum(['inmemory', 'pgvector']).default('inmemory'),
    RERANKER_PROVIDER: z.enum(['mock', 'openai', 'score']).default('mock'),
    ENABLE_DEBUG_TRACE: booleanString.default(true),
    ENABLE_API_DOCS: booleanString.default(true),
    ENABLE_METRICS: booleanString.default(false),
    SEED_ON_START: booleanString.default(false),
    CORS_ORIGIN: z.string().default('*'),
    RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
    RETRIEVAL_TOP_K: z.coerce.number().int().positive().default(10),
    RERANK_CANDIDATE_COUNT: z.coerce.number().int().positive().default(5),
    CONTEXT_DOCUMENT_COUNT: z.coerce.number().int().positive().default(3),
    RETRIEVAL_SCORE_THRESHOLD: z.coerce.number().min(-1).max(1).default(0.18),
    MAX_CONTEXT_CHARACTERS: z.coerce.number().int().positive().default(6000),
    CHUNK_MAX_CHARACTERS: z.coerce.number().int().min(100).default(900),
    CHUNK_OVERLAP_CHARACTERS: z.coerce.number().int().min(0).default(120),
    OPENAI_API_KEY: optionalNonempty,
    OPENAI_GENERATION_MODEL: optionalNonempty,
    OPENAI_EMBEDDING_MODEL: optionalNonempty,
    OPENAI_RERANK_MODEL: optionalNonempty,
    OPENAI_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
    OPENAI_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
    DATABASE_URL: optionalNonempty,
    EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(256)
  })
  .superRefine((value, context) => {
    if (value.CHUNK_OVERLAP_CHARACTERS >= value.CHUNK_MAX_CHARACTERS) {
      context.addIssue({
        code: 'custom',
        path: ['CHUNK_OVERLAP_CHARACTERS'],
        message: 'must be smaller than CHUNK_MAX_CHARACTERS'
      });
    }
    if (value.AI_PROVIDER === 'openai') {
      for (const key of /** @type {const} */ ([
        'OPENAI_API_KEY',
        'OPENAI_GENERATION_MODEL',
        'OPENAI_EMBEDDING_MODEL'
      ])) {
        if (!value[key])
          context.addIssue({
            code: 'custom',
            path: [key],
            message: `is required when AI_PROVIDER=openai`
          });
      }
    }
    if (
      value.RERANKER_PROVIDER === 'openai' &&
      (!value.OPENAI_API_KEY || !value.OPENAI_RERANK_MODEL)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['OPENAI_RERANK_MODEL'],
        message: 'key and rerank model are required for OpenAI reranking'
      });
    }
    if (value.VECTOR_STORE === 'pgvector' && !value.DATABASE_URL) {
      context.addIssue({
        code: 'custom',
        path: ['DATABASE_URL'],
        message: 'is required when VECTOR_STORE=pgvector'
      });
    }
  });

/** @param {NodeJS.ProcessEnv | Record<string, string | undefined>} source */
export function loadEnvironment(source = process.env) {
  const result = schema.safeParse(source);
  if (!result.success)
    throw new ConfigurationError('Invalid application configuration.', result.error.issues);
  return result.data;
}
