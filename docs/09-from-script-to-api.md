# From script to API

The original repository was discovered in the destination Projects folder after the new API had been built in a temporary Documents location. It contained `index.js`, `embed.js`, `similarity.js`, `store.js`, `generate.js`, and `rerank.js`, plus a real `.env`. Its non-secret source was reviewed to map the learning progression below; the learner then removed the old directory before the new repository was moved into place. The `.env` was never read, printed, or committed.

The earlier script already demonstrated the essential learning sequence: embed documents, hold vectors in memory, embed a query, calculate cosine similarity, apply a threshold, rerank candidates, assemble context, generate an answer, and abstain when retrieval is empty. Those concepts now map to the following modules:

| Earlier module  | New home                                                                  |
| --------------- | ------------------------------------------------------------------------- |
| `similarity.js` | `src/rag/cosine-similarity.js`, with dimension and zero-vector validation |
| `embed.js`      | Mock and OpenAI adapters under `src/providers/embeddings/`                |
| `store.js`      | `src/stores/in-memory-vector-store.js` and the optional pgvector adapter  |
| `rerank.js`     | Dependency-injected rerankers under `src/providers/reranking/`            |
| `generate.js`   | Grounded generators under `src/providers/generation/`                     |
| `index.js`      | Application services plus the composition root and HTTP boundary          |

The refactor removes automatic paid API calls, hard-coded models and thresholds, duplicated OpenAI clients, and direct orchestration in the entry point. It also replaces new Chat Completions generation with the Responses API, validates citations, adds deterministic offline providers, and distinguishes expected provider failures from programming errors. The original reranker also referenced an undefined `client`; provider construction in the composition root prevents that class of hidden dependency.
