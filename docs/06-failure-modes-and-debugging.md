# Failure modes and debugging

Debug in order:

1. Verify expected evidence exists.
2. Inspect chunks and metadata.
3. Inspect retrieval candidates.
4. Inspect filtering and threshold.
5. Inspect reranking.
6. Inspect selected context and truncation.
7. Inspect generation and citations.
8. Inspect provider auth/quota/rate limits/timeouts, dimensions, and database.

Deterministic embeddings mean repeatable output, not an appropriate model or chunking strategy. Operational provider failures become safe domain errors; unexpected programming errors are logged internally and sanitized externally.
