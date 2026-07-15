/** Builds the Express boundary around injected services; it does not select providers or own shutdown. */
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { Registry, collectDefaultMetrics, Counter, Histogram } from 'prom-client';
import { bulkDocumentSchema, documentSchema, querySchema } from './http/schemas.js';
import { errorHandler, notFound, requestId, validateBody } from './http/middleware.js';

export function createApp({ services, config, logger, openapiDocument }) {
  const app = express();
  const registry = new Registry();
  const requests = new Counter({
    name: 'rag_http_requests_total',
    help: 'HTTP requests',
    labelNames: ['method', 'route', 'status'],
    registers: [registry]
  });
  const latency = new Histogram({
    name: 'rag_http_request_duration_seconds',
    help: 'HTTP latency',
    labelNames: ['method', 'route'],
    registers: [registry]
  });
  if (config.ENABLE_METRICS) collectDefaultMetrics({ register: registry });
  app.disable('x-powered-by');
  app.use(requestId);
  // pino-http is callable at runtime; this cast bridges its CommonJS declaration for checkJs.
  const createHttpLogger = /** @type {any} */ (pinoHttp);
  app.use(
    createHttpLogger({
      logger,
      redact: ['req.headers.authorization', 'req.headers.cookie'],
      customProps: (request) => ({ requestId: request.id })
    })
  );
  app.use(helmet());
  app.use(cors({ origin: config.CORS_ORIGIN === '*' ? '*' : config.CORS_ORIGIN.split(',') }));
  app.use(express.json({ limit: '1mb' }));
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: config.RATE_LIMIT_MAX,
      standardHeaders: 'draft-8',
      legacyHeaders: false
    })
  );
  app.use((request, response, next) => {
    const end = latency.startTimer({ method: request.method, route: request.path });
    response.on('finish', () => {
      end();
      requests.inc({
        method: request.method,
        route: request.route?.path ?? request.path,
        status: String(response.statusCode)
      });
    });
    next();
  });
  app.get('/health', (_request, response) => response.json({ status: 'ok' }));
  app.get('/ready', async (_request, response, next) => {
    try {
      response.json({ status: 'ready', storedChunks: await services.vectorStore.count() });
    } catch (error) {
      next(error);
    }
  });
  app.post('/documents', validateBody(documentSchema), async (request, response, next) => {
    try {
      const result = await services.documentService.ingest(request.body);
      response.status(result.duplicate ? 200 : 201).json(result);
    } catch (error) {
      next(error);
    }
  });
  app.post('/documents/bulk', validateBody(bulkDocumentSchema), async (request, response, next) => {
    try {
      response.status(201).json({
        results: await services.documentService.ingestMany(request.body.documents)
      });
    } catch (error) {
      next(error);
    }
  });
  app.get('/documents', async (_request, response, next) => {
    try {
      const documents = await services.documentService.list();
      response.json({
        documents: documents.map(({ contentHash: _contentHash, ...document }) => document)
      });
    } catch (error) {
      next(error);
    }
  });
  app.delete('/documents/:id', async (request, response, next) => {
    try {
      response.json(await services.documentService.delete(request.params.id));
    } catch (error) {
      next(error);
    }
  });
  app.post('/search', validateBody(querySchema), async (request, response, next) => {
    try {
      const debug = config.ENABLE_DEBUG_TRACE && request.body.debug;
      response.json(await services.retrievalService.search(request.body.query, { debug }));
    } catch (error) {
      next(error);
    }
  });
  app.post('/answer', validateBody(querySchema), async (request, response, next) => {
    try {
      const debug = config.ENABLE_DEBUG_TRACE && request.body.debug;
      response.json(
        await services.ragService.answer(request.body.query, {
          debug,
          requestId: request.id
        })
      );
    } catch (error) {
      next(error);
    }
  });
  if (config.ENABLE_API_DOCS) {
    app.get('/openapi.json', (_request, response) => response.json(openapiDocument));
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));
  }
  if (config.ENABLE_METRICS)
    app.get('/metrics', async (_request, response) => {
      response.type(registry.contentType).send(await registry.metrics());
    });
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
