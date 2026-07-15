/** Composition root: selects adapters once and injects them inward; no HTTP module constructs dependencies. */
import pino from 'pino';
import { createMockEmbeddingProvider } from '../providers/embeddings/mock-embedding-provider.js';
import { createOpenAIEmbeddingProvider } from '../providers/embeddings/openai-embedding-provider.js';
import { createMockAnswerGenerator } from '../providers/generation/mock-answer-generator.js';
import { createOpenAIAnswerGenerator } from '../providers/generation/openai-answer-generator.js';
import { createMockReranker, createScoreReranker } from '../providers/reranking/mock-reranker.js';
import { createOpenAIReranker } from '../providers/reranking/openai-reranker.js';
import { createInMemoryVectorStore } from '../stores/in-memory-vector-store.js';
import { createPgvectorVectorStore } from '../stores/pgvector-vector-store.js';
import { createDocumentRepository } from '../stores/document-repository.js';
import { createDocumentService } from '../services/document-service.js';
import { createRetrievalService } from '../services/retrieval-service.js';
import { createRagService } from '../services/rag-service.js';

export function createContainer(config, { logger = pino({ level: config.LOG_LEVEL }) } = {}) {
  const openAI = {
    apiKey: config.OPENAI_API_KEY,
    timeout: config.OPENAI_TIMEOUT_MS,
    maxRetries: config.OPENAI_MAX_RETRIES
  };
  const embeddingProvider =
    config.AI_PROVIDER === 'openai'
      ? createOpenAIEmbeddingProvider({
          ...openAI,
          model: config.OPENAI_EMBEDDING_MODEL,
          dimensions: config.EMBEDDING_DIMENSIONS
        })
      : createMockEmbeddingProvider({ dimensions: config.EMBEDDING_DIMENSIONS });
  const answerGenerator =
    config.AI_PROVIDER === 'openai'
      ? createOpenAIAnswerGenerator({ ...openAI, model: config.OPENAI_GENERATION_MODEL })
      : createMockAnswerGenerator();
  const reranker =
    config.RERANKER_PROVIDER === 'openai'
      ? createOpenAIReranker({ ...openAI, model: config.OPENAI_RERANK_MODEL })
      : config.RERANKER_PROVIDER === 'score'
        ? createScoreReranker()
        : createMockReranker();
  const vectorStore =
    config.VECTOR_STORE === 'pgvector'
      ? createPgvectorVectorStore({
          connectionString: config.DATABASE_URL,
          dimensions: config.EMBEDDING_DIMENSIONS
        })
      : createInMemoryVectorStore({ dimensions: config.EMBEDDING_DIMENSIONS });
  const documentRepository = createDocumentRepository();
  const documentService = createDocumentService({
    embeddingProvider,
    vectorStore,
    documentRepository,
    config
  });
  const retrievalService = createRetrievalService({
    embeddingProvider,
    vectorStore,
    reranker,
    config
  });
  const ragService = createRagService({ retrievalService, answerGenerator, config });
  return {
    logger,
    embeddingProvider,
    answerGenerator,
    reranker,
    vectorStore,
    documentRepository,
    documentService,
    retrievalService,
    ragService
  };
}
