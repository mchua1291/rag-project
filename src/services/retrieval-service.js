/** Makes every query-vector→candidate→filter→rerank decision observable without knowing about HTTP. */
import { deduplicateCandidates, filterCandidates } from '../rag/pipeline-utilities.js';

export function createRetrievalService({ embeddingProvider, vectorStore, reranker, config }) {
  return {
    async search(query, { debug = false } = {}) {
      const timings = {};
      const started = performance.now();
      let stage = performance.now();
      const queryVector = await embeddingProvider.embedText(query);
      timings.embeddingMs = performance.now() - stage;
      stage = performance.now();
      const initial = await vectorStore.search(queryVector, config.RETRIEVAL_TOP_K);
      timings.vectorSearchMs = performance.now() - stage;
      stage = performance.now();
      const passed = filterCandidates(initial, config.RETRIEVAL_SCORE_THRESHOLD);
      timings.filteringMs = performance.now() - stage;
      stage = performance.now();
      const reranked = await reranker.rerank(query, passed.slice(0, config.RERANK_CANDIDATE_COUNT));
      timings.rerankingMs = performance.now() - stage;
      const candidates = deduplicateCandidates(reranked);
      timings.totalMs = performance.now() - started;
      const trace = debug
        ? {
            normalizedQuery: query.trim().toLowerCase(),
            queryEmbeddingDimensions: queryVector.length,
            totalStoredChunks: await vectorStore.count(),
            topK: config.RETRIEVAL_TOP_K,
            threshold: config.RETRIEVAL_SCORE_THRESHOLD,
            initialCandidates: initial.map(({ id, score }) => ({ id, score })),
            rejectedCandidateIds: initial
              .filter((candidate) => !passed.includes(candidate))
              .map(({ id }) => id),
            rerankedCandidateIds: reranked.map(({ id }) => id),
            provider: embeddingProvider.getProviderName(),
            reranker: reranker.getProviderName(),
            timings
          }
        : undefined;
      return { candidates, trace, timings };
    }
  };
}
