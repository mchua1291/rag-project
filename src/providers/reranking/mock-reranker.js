/** Deterministically reranks candidates using lexical overlap plus vector score; it makes no network calls. */
export function createMockReranker() {
  const stopWords = new Set([
    'a',
    'an',
    'and',
    'because',
    'did',
    'do',
    'for',
    'how',
    'of',
    's',
    'the',
    'to',
    'was',
    'what',
    'why'
  ]);
  const termsFor = (text) =>
    (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
      .map((term) => term.replace(/(ing|ed|s)$/, ''))
      .filter((term) => term.length > 1 && !stopWords.has(term));
  return {
    getProviderName: () => 'mock',
    async rerank(query, candidates) {
      const queryTerms = new Set(termsFor(query));
      return (
        candidates
          .map((candidate) => {
            const terms = new Set(termsFor(candidate.content));
            const overlap =
              [...queryTerms].filter((term) => terms.has(term)).length /
              Math.max(1, queryTerms.size);
            return { ...candidate, rerankScore: candidate.score * 0.7 + overlap * 0.3 };
          })
          // Zero meaningful lexical overlap gives mock mode a deterministic
          // rejection path rather than treating an accidental hash collision as evidence.
          .filter((candidate) => candidate.rerankScore > candidate.score * 0.7)
          .sort((a, b) => b.rerankScore - a.rerankScore)
      );
    }
  };
}

/** Preserves vector-score ordering, useful as a no-op production baseline. */
export function createScoreReranker() {
  return { getProviderName: () => 'score', rerank: async (_query, candidates) => candidates };
}
