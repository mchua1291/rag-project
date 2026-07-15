/** Creates validated, immutable-enough document records; request parsing remains an HTTP concern. */
import { createHash, randomUUID } from 'node:crypto';
import { ValidationError } from './errors.js';

/** @param {{id?: string,title:string,source:string,content:string,metadata?:Record<string,unknown>}} input */
export function createDocument(input) {
  if (!input?.title?.trim() || !input?.source?.trim() || !input?.content?.trim())
    throw new ValidationError('Document title, source, and content are required.');
  const content = input.content.trim();
  return {
    id: input.id ?? randomUUID(),
    title: input.title.trim(),
    source: input.source.trim(),
    content,
    metadata: input.metadata ?? {},
    contentHash: createHash('sha256').update(content).digest('hex'),
    createdAt: new Date().toISOString()
  };
}
