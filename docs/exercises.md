# Exercises

1. Change threshold and predict the first evaluation change.
2. Add a metadata filter.
3. Demonstrate a zero-vector error.
4. Compare top-1 with top-3 context.
5. Add conflicting evidence.
6. Add another chunking strategy.
7. Add hybrid lexical/vector ranking.
8. Add an evaluation false positive.
9. Return an invalid citation.
10. Compare mock and OpenAI traces.
11. Design tenant boundaries.
12. Place an event queue and define idempotency.

## Hints

Calibrate thresholds with precision/recall. Restrict tenants before top-K. Normalize hybrid score components. Place a queue between accepted ingestion and workers; content hash plus tenant can be an idempotency key. Never retain an unsupported answer after citation failure.
