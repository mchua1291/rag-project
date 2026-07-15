# API walkthrough

1. Start with SEED_ON_START=true.
2. Inspect health, ready, and docs endpoints.
3. POST requests.http sample documents; document-service shows text→chunk→embedding.
4. POST search with debug=true; inspect scores, rejects, reranking, and timings.
5. POST answer; rag-service bounds context and validates citations.
6. Ask about 2029 revenue to observe skipped generation.
7. Set conditional OpenAI variables for live adapters.
8. Configure, migrate, and select pgvector to switch storage.
