/** Generates deterministic cited answers for pipeline tests; fluency is deliberately secondary to inspectability. */
export function createMockAnswerGenerator() {
  return {
    getProviderName: () => 'mock',
    async generateGroundedAnswer({ query, contextChunks }) {
      if (contextChunks.length === 0)
        return {
          answer: null,
          citedChunkIds: [],
          abstained: true,
          abstentionReason: 'NO_CONTEXT',
          usage: null
        };
      const first = contextChunks[0];
      const firstSentence = first.content.match(/^.*?[.!?](?:\s|$)/)?.[0]?.trim() ?? first.content;
      return {
        answer: `${firstSentence} [C1]`,
        citedChunkIds: [first.id],
        abstained: false,
        abstentionReason: null,
        usage: null,
        metadata: { provider: 'mock', queryLength: query.length }
      };
    }
  };
}
