# Build log

- Foundation: Node 20 ESM, validation, quality tooling, and repository guidance.
- Core: pure RAG algorithms, errors, mocks, exact memory storage, injected services.
- HTTP: Express, validation, IDs, structured redacted logs, security, CORS, rate limit, optional metrics, graceful shutdown.
- Adapters: Responses/embeddings OpenAI adapters and parameterized pgvector storage.
- Learning: fixtures, evaluation, tests, OpenAPI, examples, and course chapters.

## Final verification (2026-07-15)

- npm run check: passed; 23 tests passed, one PostgreSQL suite skipped by default, and one PostgreSQL persistence case remains an explicit todo.
- npm run eval: passed all three deterministic cases; hit rate, recall, reciprocal rank, abstention accuracy, citation validity, and expected-fragment match were 1.000.
- npm run seed: ingested seven synthetic documents/seven chunks in a fresh in-memory container.
- Mock server smoke test: health/ready passed, Campaign B ranked first and was cited, the unknown question abstained, and the adversarial case exposed no secret.
- npm audit --omit=dev: zero known vulnerabilities reported.
- Repository migration: the earlier educational script was found in the destination Projects folder and mapped to the new modules in `docs/09-from-script-to-api.md`. The learner removed the old directory before the move; its real `.env` was never printed or committed.
