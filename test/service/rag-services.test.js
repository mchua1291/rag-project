/** Covers service lifecycle, retrieval, abstention, deletion, reranker rejection, and invalid citations offline. */
import { beforeEach, describe, expect, it } from 'vitest';
import { loadEnvironment } from '../../src/config/environment.js';
import { createContainer } from '../../src/bootstrap/create-container.js';
import { createRagService } from '../../src/services/rag-service.js';

let container;
beforeEach(() => {
  container = createContainer(
    loadEnvironment({ NODE_ENV: 'test', LOG_LEVEL: 'silent', RETRIEVAL_SCORE_THRESHOLD: '0.18' })
  );
});
const campaign = {
  id: 'campaign-b',
  title: 'Campaign B Review',
  source: 'synthetic',
  content: 'Campaign B failed because of poor audience segmentation.'
};

describe('application services', () => {
  it('ingests, finds, and deduplicates a document', async () => {
    const created = await container.documentService.ingest(campaign);
    const duplicate = await container.documentService.ingest({ ...campaign, id: 'another' });
    expect(created.duplicate).toBe(false);
    expect(duplicate.duplicate).toBe(true);
    const search = await container.retrievalService.search('Why did Campaign B fail?');
    expect(search.candidates[0].documentId).toBe('campaign-b');
  });
  it('creates a grounded cited answer', async () => {
    await container.documentService.ingest(campaign);
    const result = await container.ragService.answer('Why did Campaign B fail?', {
      debug: true,
      requestId: 'r1'
    });
    expect(result).toMatchObject({ abstained: false, meta: { provider: 'mock' } });
    expect(result.answer).toContain('poor audience segmentation');
    expect(result.citations[0].documentId).toBe('campaign-b');
    expect(result.trace.selectedContextIds).toHaveLength(1);
  });
  it('abstains without documents and skips generation', async () => {
    const result = await container.ragService.answer('unknown', { debug: true });
    expect(result).toMatchObject({
      abstained: true,
      abstentionReason: 'NO_CANDIDATES_ABOVE_THRESHOLD',
      citations: [],
      trace: { generationSkipped: true }
    });
  });
  it('supports threshold and reranker rejection', async () => {
    await container.documentService.ingest(campaign);
    const strict = createContainer(
      loadEnvironment({ NODE_ENV: 'test', LOG_LEVEL: 'silent', RETRIEVAL_SCORE_THRESHOLD: '1' })
    );
    await strict.documentService.ingest(campaign);
    expect((await strict.ragService.answer('unrelated query')).abstained).toBe(true);
    const rejecting = createRagService({
      retrievalService: { search: async () => ({ candidates: [] }) },
      answerGenerator: container.answerGenerator,
      config: loadEnvironment({})
    });
    expect((await rejecting.answer('anything')).abstained).toBe(true);
  });
  it('fails closed on an invented citation', async () => {
    const service = createRagService({
      retrievalService: {
        search: async () => ({
          candidates: [
            { id: 'real', documentId: 'd', title: 't', source: 's', content: 'evidence', score: 1 }
          ]
        })
      },
      answerGenerator: {
        getProviderName: () => 'bad',
        generateGroundedAnswer: async () => ({
          answer: 'bad',
          citedChunkIds: ['invented'],
          abstained: false,
          abstentionReason: null
        })
      },
      config: loadEnvironment({})
    });
    await expect(service.answer('q')).rejects.toMatchObject({ code: 'INVALID_GENERATED_CITATION' });
  });
  it('deletes documents and their chunks', async () => {
    await container.documentService.ingest(campaign);
    const result = await container.documentService.delete('campaign-b');
    expect(result.deletedChunks).toBe(1);
    expect(await container.documentService.list()).toEqual([]);
  });
});
