/** Contains pure candidate transformations so each retrieval decision is independently testable. */

/** @template {{id:string,score:number}} T @param {T[]} candidates @param {number} topK */
export function rankCandidates(candidates, topK) {
  return [...candidates]
    .sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id)))
    .slice(0, topK);
}
/** Scores vary by model and dataset, so this configurable threshold is experimental—not confidence. */
export function filterCandidates(candidates, threshold) {
  return candidates.filter((candidate) => candidate.score >= threshold);
}
/** @param {Array<{id:string,documentId:string,content:string,score:number}>} candidates */
export function deduplicateCandidates(candidates) {
  const seen = new Set();
  return candidates.filter((candidate) => {
    const key = `${candidate.documentId}:${candidate.content.toLowerCase().replace(/\W/g, '').slice(0, 120)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
/** @param {Array<{id:string,documentId:string,content:string}>} candidates @param {{maxCharacters:number,maxChunks:number}} limits */
export function assembleContext(candidates, { maxCharacters, maxChunks }) {
  const selected = [];
  let characters = 0;
  for (const candidate of candidates) {
    if (selected.length >= maxChunks) break;
    const remaining = maxCharacters - characters;
    if (remaining <= 0) break;
    const content = candidate.content.slice(0, remaining);
    if (content) {
      selected.push({ ...candidate, content });
      characters += content.length;
    }
  }
  return { chunks: selected, characterCount: characters };
}
/** @param {string[]} citedChunkIds @param {{id:string}[]} suppliedChunks */
export function invalidCitationIds(citedChunkIds, suppliedChunks) {
  const allowed = new Set(suppliedChunks.map(({ id }) => id));
  return citedChunkIds.filter((id) => !allowed.has(id));
}
