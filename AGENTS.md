# Educational RAG API

This repository teaches modern Node.js and transparent RAG mechanics through a working REST API.

## Commands

- Node.js 20+; install with `npm install` (use `cmd /c npm install` if PowerShell blocks npm.ps1).
- Start: `npm start`; development: `npm run dev`; seed: `npm run seed`; evaluate: `npm run eval`.
- Quality: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run check`.

## Architecture rules

- `src/bootstrap` is the composition root. HTTP code never constructs providers.
- Keep domain/RAG algorithms framework-free and dependency-injected.
- Default tests and evaluations must be deterministic, offline, and must never call OpenAI.
- Add meaningful module comments and JSDoc; explain intent, invariants, boundaries, and tradeoffs.
- Validate inputs, parameterize SQL, redact secrets, never log embeddings or authorization headers, and never commit `.env`.
- A change is done when formatting, linting, static checks, tests, and relevant evaluations pass and docs remain accurate.

See `src/` for runtime code, `test/` for tests, `data/` for synthetic fixtures, `scripts/` for operations, `openapi/` for the API contract, and `docs/` for the course material.
