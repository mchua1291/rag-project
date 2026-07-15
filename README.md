# Educational RAG API

A working, offline-first Node.js REST API that exposes Retrieval-Augmented Generation mechanics instead of hiding them behind a framework. It ingests synthetic documents, chunks and embeds them, performs exact retrieval, filters and reranks candidates, assembles bounded context, generates a cited answer, validates citations, and abstains when evidence is weak.

> This sample has no authentication. Do not expose it publicly as-is or ingest confidential data.

## Quickstart on Windows

Prerequisites: Node.js 20+ and npm. PostgreSQL, Docker, and an OpenAI key are optional.

    cmd /c npm install
    cmd /c npm run check
    $env:SEED_ON_START='true'
    cmd /c npm start

If PowerShell permits npm.ps1, ordinary npm commands work too. Browse http://localhost:3000/docs or run requests.http.

    curl.exe http://localhost:3000/health
    curl.exe -X POST http://localhost:3000/answer -H "Content-Type: application/json" -d "{\"query\":\"Why did Campaign B fail?\",\"debug\":true}"
    Invoke-RestMethod http://localhost:3000/search -Method Post -ContentType 'application/json' -Body '{"query":"Why did Campaign B fail?","debug":true}'

A grounded mock response contains an answer, abstained=false, citations to selected chunks, provider metadata, and—only when enabled and requested—a trace. An unknown question returns answer=null, abstained=true, NO_CANDIDATES_ABOVE_THRESHOLD, and no citations.

## Architecture

src/bootstrap/create-container.js selects providers and injects them into framework-free services. Express stays at the boundary in src/app.js. Mock embeddings are deterministic normalized lexical hash vectors: excellent for repeatable mechanics, not genuine semantic understanding. In-memory exact search is the default. See docs/00-architecture.md and docs/04-rag-pipeline.md.

## Commands

| Command                                              | Purpose                                                |
| ---------------------------------------------------- | ------------------------------------------------------ |
| npm run dev / npm start                              | Watch/start server                                     |
| npm test / npm run test:watch                        | Offline tests                                          |
| npm run coverage                                     | Coverage report                                        |
| npm run lint, format, format:check, typecheck, check | Quality gates                                          |
| npm run seed                                         | Verify synthetic ingestion in a fresh configured store |
| npm run eval                                         | Offline evaluation; writes ignored generated-results   |
| npm run db:migrate, db:reset, test:postgres          | Optional pgvector operations                           |

For a populated in-memory server use SEED_ON_START=true. A standalone seed process cannot preserve in-memory state after it exits.

## Optional OpenAI mode

Copy .env.example values into your own ignored .env or set environment variables. This project does not auto-load .env; use your approved environment mechanism. Set AI_PROVIDER=openai plus the key and generation/embedding models. OpenAI reranking is independently selected. The adapter uses the official SDK, embeddings endpoint, and Responses API structured output. Default tests force mock mode and spend no credits.

## Optional pgvector mode

Use an existing database or docker compose up -d, set VECTOR_STORE=pgvector and DATABASE_URL, keep dimensions at 256 for the sample migration, then run npm run db:migrate. The adapter persists chunks; source-document listing remains process-local, a documented limitation. Protect database and metrics endpoints in production.

## Troubleshooting

- PowerShell blocks npm.ps1: use cmd /c npm; do not change execution policy.
- npm times out on VPN: check the approved corporate network path; never disable TLS or choose an untrusted registry.
- Cannot use import: confirm Node 20+, package type=module, and explicit .js import extensions.
- Configuration error: read safe details; OpenAI/database fields are conditional.
- OpenAI 401 means invalid credentials. A 429 rate limit is transient; 429 insufficient_quota is not retried.
- Vector mismatch: model, migration column, and EMBEDDING_DIMENSIONS must agree; re-index after changes.
- PostgreSQL unavailable: confirm server, extension, URL, and migration; use inmemory for study.

Production work still needs auth, tenant isolation, durable source storage, jobs, managed secrets, distributed observability, safety policy, and evaluation gates.
