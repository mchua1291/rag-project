/** Owns HTTP input schemas and limits; services still enforce their own domain invariants. */
import { z } from 'zod';
export const documentSchema = z.object({
  id: z.string().min(1).max(120).optional(),
  title: z.string().trim().min(1).max(300),
  source: z.string().trim().min(1).max(500),
  content: z.string().trim().min(1).max(1_000_000),
  metadata: z.record(z.string(), z.unknown()).optional()
});
export const bulkDocumentSchema = z.object({ documents: z.array(documentSchema).min(1).max(50) });
export const querySchema = z.object({
  query: z.string().trim().min(1).max(10_000),
  debug: z.boolean().optional().default(false)
});
