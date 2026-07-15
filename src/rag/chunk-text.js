/** Segments text with readable boundaries and overlap; it does not tokenize or infer semantics. */
import { createHash } from 'node:crypto';

/** @param {{documentId:string,text:string,maxCharacters:number,overlapCharacters:number}} options */
export function chunkText({ documentId, text, maxCharacters, overlapCharacters }) {
  const normalized = text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
  const chunks = [];
  let start = 0;
  while (start < normalized.length) {
    let end = Math.min(start + maxCharacters, normalized.length);
    if (end < normalized.length) {
      const boundary = Math.max(
        normalized.lastIndexOf('\n', end),
        normalized.lastIndexOf('. ', end),
        normalized.lastIndexOf(' ', end)
      );
      if (boundary > start + Math.floor(maxCharacters * 0.5)) end = boundary + 1;
    }
    const content = normalized.slice(start, end).trim();
    if (content)
      chunks.push({
        id: `${documentId}:${chunks.length}:${createHash('sha256').update(content).digest('hex').slice(0, 10)}`,
        documentId,
        index: chunks.length,
        content,
        startCharacter: start,
        endCharacter: end
      });
    if (end === normalized.length) break;
    start = Math.max(start + 1, end - overlapCharacters);
  }
  return chunks;
}
