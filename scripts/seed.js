/** Verifies seed ingestion in a fresh offline container; server-side persistence is controlled by SEED_ON_START. */
import fs from 'node:fs/promises';
import { loadEnvironment } from '../src/config/environment.js';
import { createContainer } from '../src/bootstrap/create-container.js';
const config = loadEnvironment({
  ...process.env,
  AI_PROVIDER: 'mock',
  VECTOR_STORE: process.env.VECTOR_STORE ?? 'inmemory'
});
const container = createContainer(config);
const documents = JSON.parse(
  await fs.readFile(new URL('../data/seed-documents.json', import.meta.url), 'utf8')
);
const results = await container.documentService.ingestMany(documents);
console.log(
  `Seeded ${results.length} synthetic documents into ${container.vectorStore.getStoreName()} (${await container.vectorStore.count()} chunks).`
);
await container.vectorStore.close();
