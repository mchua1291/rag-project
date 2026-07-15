CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS documents (
  id text PRIMARY KEY, title text NOT NULL, source text NOT NULL, content text NOT NULL,
  content_hash text NOT NULL UNIQUE, metadata jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now()
);
-- Replace 256 if EMBEDDING_DIMENSIONS differs before applying this educational migration.
CREATE TABLE IF NOT EXISTS chunks (
  id text PRIMARY KEY, document_id text NOT NULL, chunk_index integer NOT NULL, content text NOT NULL,
  title text NOT NULL, source text NOT NULL, metadata jsonb NOT NULL DEFAULT '{}', embedding vector(256) NOT NULL
);
CREATE INDEX IF NOT EXISTS chunks_embedding_hnsw ON chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS chunks_document_id ON chunks (document_id);
