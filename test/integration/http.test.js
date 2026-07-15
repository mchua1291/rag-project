/** Exercises the public contract in-process; Supertest does not require a separately running server. */
import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import pino from 'pino';
import { loadEnvironment } from '../../src/config/environment.js';
import { createContainer } from '../../src/bootstrap/create-container.js';
import { createApp } from '../../src/app.js';
import { ProviderError } from '../../src/domain/errors.js';
let app;
beforeEach(() => {
  const config = loadEnvironment({ NODE_ENV: 'test', LOG_LEVEL: 'silent', RATE_LIMIT_MAX: '1000' });
  const services = createContainer(config, { logger: pino({ level: 'silent' }) });
  app = createApp({
    services,
    config,
    logger: services.logger,
    openapiDocument: { openapi: '3.1.0', info: { title: 'test', version: '1' }, paths: {} }
  });
});
const document = {
  id: 'campaign-b',
  title: 'Campaign B',
  source: 'synthetic',
  content: 'Campaign B failed because of poor audience segmentation.'
};
describe('HTTP API', () => {
  it('reports health and readiness', async () => {
    expect((await request(app).get('/health')).status).toBe(200);
    expect((await request(app).get('/ready')).body).toMatchObject({
      status: 'ready',
      storedChunks: 0
    });
  });
  it('creates, lists, searches, answers, and deletes', async () => {
    expect((await request(app).post('/documents').send(document)).status).toBe(201);
    expect((await request(app).post('/documents').send(document)).status).toBe(200);
    expect((await request(app).get('/documents')).body.documents).toHaveLength(1);
    const search = await request(app)
      .post('/search')
      .send({ query: 'Why did Campaign B fail?', debug: true });
    expect(search.body.candidates[0].documentId).toBe('campaign-b');
    const answer = await request(app)
      .post('/answer')
      .send({ query: 'Why did Campaign B fail?', debug: true });
    expect(answer.body.abstained).toBe(false);
    expect(answer.body.citations[0].chunkId).toBeTruthy();
    expect((await request(app).delete('/documents/campaign-b')).status).toBe(200);
  });
  it('bulk ingests and abstains on missing evidence', async () => {
    expect(
      (
        await request(app)
          .post('/documents/bulk')
          .send({
            documents: [
              document,
              { ...document, id: 'a', content: 'Campaign A used strong targeting.' }
            ]
          })
      ).status
    ).toBe(201);
    const emptyConfig = loadEnvironment({ NODE_ENV: 'test', LOG_LEVEL: 'silent' });
    const emptyServices = createContainer(emptyConfig, { logger: pino({ level: 'silent' }) });
    const emptyApp = createApp({
      services: emptyServices,
      config: emptyConfig,
      logger: emptyServices.logger,
      openapiDocument: {}
    });
    const result = await request(emptyApp)
      .post('/answer')
      .send({ query: 'What was 2029 revenue?' });
    expect(result.body).toMatchObject({ abstained: true, citations: [] });
  });
  it('returns safe validation, provider, and 404 errors with request IDs', async () => {
    const invalid = await request(app).post('/answer').send({ query: '' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error).toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(invalid.body.error.requestId).toBeTruthy();
    expect((await request(app).get('/missing')).body.error.code).toBe('ROUTE_NOT_FOUND');
  });
  it('serves API documentation', async () => {
    expect((await request(app).get('/openapi.json')).status).toBe(200);
    expect((await request(app).get('/docs/')).status).toBe(200);
  });
  it('maps provider errors safely and enforces the configured rate limit', async () => {
    const config = loadEnvironment({
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      RATE_LIMIT_MAX: '1'
    });
    const services = createContainer(config, { logger: pino({ level: 'silent' }) });
    services.retrievalService = {
      search: async () => {
        throw new ProviderError('The upstream provider is unavailable.', {
          code: 'PROVIDER_UNAVAILABLE',
          status: 503
        });
      }
    };
    const limitedApp = createApp({
      services,
      config,
      logger: services.logger,
      openapiDocument: {}
    });
    const providerFailure = await request(limitedApp).post('/search').send({ query: 'test' });
    expect(providerFailure.status).toBe(503);
    expect(providerFailure.body.error).toMatchObject({ code: 'PROVIDER_UNAVAILABLE' });
    expect(providerFailure.body.error.stack).toBeUndefined();
    expect((await request(limitedApp).get('/health')).status).toBe(429);
  });
});
