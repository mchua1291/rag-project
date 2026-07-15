/** Computes vector geometry only; cosine is a ranking heuristic, never truth or calibrated confidence. */
import { VectorDimensionError, ValidationError } from '../domain/errors.js';

/** @param {number[]} left @param {number[]} right */
export function cosineSimilarity(left, right) {
  if (left.length !== right.length) throw new VectorDimensionError(left.length, right.length);
  let dot = 0,
    leftNorm = 0,
    rightNorm = 0;
  for (let index = 0; index < left.length; index += 1) {
    dot += left[index] * right[index];
    leftNorm += left[index] ** 2;
    rightNorm += right[index] ** 2;
  }
  if (leftNorm === 0 || rightNorm === 0)
    throw new ValidationError('Cosine similarity is undefined for a zero vector.');
  return dot / Math.sqrt(leftNorm * rightNorm);
}
