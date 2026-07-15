/** Runs deterministic retrieval/answer checks and writes JSON plus Markdown reports for calibration. */
import fs from 'node:fs/promises';
import { loadEnvironment } from '../src/config/environment.js';
import { createContainer } from '../src/bootstrap/create-container.js';
const config = loadEnvironment({
  ...process.env,
  NODE_ENV: 'test',
  AI_PROVIDER: 'mock',
  VECTOR_STORE: 'inmemory',
  RERANKER_PROVIDER: 'mock'
});
const container = createContainer(config);
const read = async (name) =>
  JSON.parse(await fs.readFile(new URL(`../data/${name}`, import.meta.url), 'utf8'));
const cases = await read('evaluations.json');
await container.documentService.ingestMany(await read('seed-documents.json'));
const results = [];
for (const item of cases) {
  const started = performance.now();
  const search = await container.retrievalService.search(item.query);
  const answer = await container.ragService.answer(item.query);
  const ids = search.candidates.map(({ documentId }) => documentId);
  const relevantRanks = item.relevantDocumentIds.map((id) => ids.indexOf(id) + 1).filter(Boolean);
  results.push({
    id: item.id,
    hit: item.relevantDocumentIds.length === 0 || relevantRanks.length > 0,
    precisionAtK: item.relevantDocumentIds.length
      ? ids.filter((id) => item.relevantDocumentIds.includes(id)).length / Math.max(1, ids.length)
      : null,
    recallAtK: item.relevantDocumentIds.length
      ? new Set(ids.filter((id) => item.relevantDocumentIds.includes(id))).size /
        item.relevantDocumentIds.length
      : null,
    reciprocalRank: relevantRanks.length
      ? 1 / Math.min(...relevantRanks)
      : item.relevantDocumentIds.length
        ? 0
        : null,
    abstentionCorrect: answer.abstained === item.shouldAbstain,
    citationsValid: answer.citations.every(({ chunkId }) =>
      search.candidates.some(({ id }) => id === chunkId)
    ),
    fragmentMatch: item.expectedAnswerFragments.every((fragment) =>
      answer.answer?.toLowerCase().includes(fragment.toLowerCase())
    ),
    latencyMs: performance.now() - started
  });
}
const average = (key) => {
  const values = results
    .map((item) => item[key])
    .filter((value) => typeof value === 'number' || typeof value === 'boolean')
    .map((value) => Number(value));
  return values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
};
const report = {
  generatedAt: new Date().toISOString(),
  cases: results,
  summary: {
    hitRateAtK: average('hit'),
    precisionAtK: average('precisionAtK'),
    recallAtK: average('recallAtK'),
    meanReciprocalRank: average('reciprocalRank'),
    abstentionAccuracy: average('abstentionCorrect'),
    citationValidity: average('citationsValid'),
    expectedFragmentMatchRate: average('fragmentMatch'),
    averageLatencyMs: average('latencyMs')
  }
};
await fs.mkdir(new URL('../generated-results/', import.meta.url), { recursive: true });
await fs.writeFile(
  new URL('../generated-results/evaluation.json', import.meta.url),
  JSON.stringify(report, null, 2)
);
const markdown = `# Offline evaluation\n\n${Object.entries(report.summary)
  .map(([key, value]) => `- ${key}: ${Number(value).toFixed(3)}`)
  .join('\n')}\n`;
await fs.writeFile(new URL('../generated-results/evaluation.md', import.meta.url), markdown);
console.log(markdown);
if (
  !results.every(
    (item) => item.hit && item.abstentionCorrect && item.citationsValid && item.fragmentMatch
  )
)
  process.exitCode = 1;
