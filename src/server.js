/** Executable lifecycle boundary: loads config, seeds optionally, starts HTTP, and drains resources on signals. */
import fs from 'node:fs/promises';
import YAML from 'yaml';
import { loadEnvironment } from './config/environment.js';
import { createContainer } from './bootstrap/create-container.js';
import { createApp } from './app.js';

const config = loadEnvironment();
const container = createContainer(config);
const openapiDocument = YAML.parse(
  await fs.readFile(new URL('../openapi/openapi.yaml', import.meta.url), 'utf8')
);
if (config.SEED_ON_START) {
  const seed = JSON.parse(
    await fs.readFile(new URL('../data/seed-documents.json', import.meta.url), 'utf8')
  );
  await container.documentService.ingestMany(seed);
}
const app = createApp({ services: container, config, logger: container.logger, openapiDocument });
const server = app.listen(config.PORT, () =>
  container.logger.info(
    {
      port: config.PORT,
      environment: config.NODE_ENV,
      aiProvider: config.AI_PROVIDER,
      reranker: config.RERANKER_PROVIDER,
      vectorStore: config.VECTOR_STORE,
      debugTrace: config.ENABLE_DEBUG_TRACE
    },
    'RAG API listening'
  )
);
async function shutdown(signal) {
  container.logger.info({ signal }, 'shutting down');
  server.close(async () => {
    await container.vectorStore.close();
    process.exitCode = 0;
  });
  setTimeout(() => {
    process.exitCode = 1;
    server.closeAllConnections();
  }, 10_000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
