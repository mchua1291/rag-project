# RAG pipeline

Ingestion validates, deduplicates, chunks with overlap, embeds, and indexes vectors with provenance. Retrieval embeds the query, ranks top-K, applies an experimental threshold, optionally reranks fewer candidates, and deduplicates. Context assembly enforces count and character limits.

Generation receives a question and delimited evidence. Retrieved text is untrusted: prompt injection cannot change system instructions. Citations are checked against supplied context. No candidate means early abstention; an invented citation fails closed. Weak, conflicting, outdated, or malicious context can contaminate answers. Fewer strong chunks often beat many mediocre chunks.
