/** Keeps source documents separate from the vector index so CRUD does not leak embedding details. */
import { NotFoundError } from '../domain/errors.js';

export function createDocumentRepository() {
  const documents = new Map();
  return {
    async create(document) {
      documents.set(document.id, structuredClone(document));
      return structuredClone(document);
    },
    async findByHash(hash) {
      return structuredClone(
        [...documents.values()].find((document) => document.contentHash === hash) ?? null
      );
    },
    async findById(id) {
      return structuredClone(documents.get(id) ?? null);
    },
    async list() {
      return [...documents.values()].map((document) => structuredClone(document));
    },
    async delete(id) {
      if (!documents.has(id)) throw new NotFoundError(`Document ${id} was not found.`);
      documents.delete(id);
    }
  };
}
