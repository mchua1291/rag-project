# Architecture

```mermaid
flowchart LR
  Client --> Express --> RagService --> RetrievalService
  Express --> DocumentService
  DocumentService --> EmbeddingProvider
  DocumentService --> VectorStore
  RetrievalService --> EmbeddingProvider
  RetrievalService --> VectorStore
  RetrievalService --> Reranker
  RagService --> AnswerGenerator
  VectorStore --> Memory[(In-memory index)]
  VectorStore -. optional .-> PG[(PostgreSQL/pgvector)]
```

The composition root selects adapters, then injects interfaces inward. This keeps provider choice out of handlers and allows direct service tests. An answer request embeds, searches top-K, applies a dataset-dependent threshold, reranks, deduplicates, bounds context, generates, validates citations against supplied IDs, and responds or fails closed.

Dependencies point from HTTP/adapters toward services and pure functions. The sample simplifies auth, jobs, tenants, distributed state, and token-aware chunking. In-memory exact search checks every vector and is transparent but O(n). Production pgvector can use HNSW approximate search for lower latency with recall/tuning tradeoffs. Memory is disposable; pgvector is durable and heavier.
