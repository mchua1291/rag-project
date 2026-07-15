/** Coordinates text→chunks→embeddings→indexing and owns duplicate/document lifecycle semantics. */
import { createDocument } from '../domain/document.js';
import { chunkText } from '../rag/chunk-text.js';

export function createDocumentService({
  embeddingProvider,
  vectorStore,
  documentRepository,
  config
}) {
  return {
    async ingest(input) {
      const document = createDocument(input);
      const duplicate = await documentRepository.findByHash(document.contentHash);
      if (duplicate) return { document: duplicate, duplicate: true, chunkCount: 0 };
      const chunks = chunkText({
        documentId: document.id,
        text: document.content,
        maxCharacters: config.CHUNK_MAX_CHARACTERS,
        overlapCharacters: config.CHUNK_OVERLAP_CHARACTERS
      });
      // Provider calls are async because live adapters cross a network boundary, even though mocks resolve immediately.
      const vectors = await embeddingProvider.embedMany(chunks.map((chunk) => chunk.content));
      await vectorStore.upsertMany(
        chunks.map((chunk, index) => ({
          ...chunk,
          title: document.title,
          source: document.source,
          metadata: document.metadata,
          vector: vectors[index]
        }))
      );
      await documentRepository.create(document);
      return { document, duplicate: false, chunkCount: chunks.length };
    },
    async ingestMany(inputs) {
      return Promise.all(inputs.map((input) => this.ingest(input)));
    },
    list: () => documentRepository.list(),
    async delete(id) {
      await documentRepository.delete(id);
      return { deletedChunks: await vectorStore.deleteByDocumentId(id) };
    }
  };
}
