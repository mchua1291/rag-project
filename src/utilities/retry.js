/** Implements bounded retry policy for transient providers; invalid auth, requests, and exhausted quota fail immediately. */
import { setTimeout as delay } from 'node:timers/promises';

export function classifyOpenAIError(error) {
  const status = error?.status;
  const code = error?.code ?? error?.error?.code;
  if (status === 401)
    return { code: 'PROVIDER_AUTHENTICATION_FAILED', retryable: false, status: 502 };
  if (code === 'insufficient_quota')
    return { code: 'PROVIDER_QUOTA_EXHAUSTED', retryable: false, status: 503 };
  if (status === 429) return { code: 'PROVIDER_RATE_LIMITED', retryable: true, status: 503 };
  if (error?.name === 'AbortError' || code === 'ETIMEDOUT')
    return { code: 'PROVIDER_TIMEOUT', retryable: true, status: 504 };
  if (status >= 500 || ['ECONNRESET', 'ENOTFOUND'].includes(code))
    return { code: 'PROVIDER_UNAVAILABLE', retryable: true, status: 503 };
  return { code: 'PROVIDER_REQUEST_FAILED', retryable: false, status: 502 };
}
/** @template T @param {()=>Promise<T>} operation @param {{retries:number,baseDelayMs?:number,isRetryable?:(error:any)=>boolean}} options */
export async function withRetry(
  operation,
  { retries, baseDelayMs = 100, isRetryable = (error) => classifyOpenAIError(error).retryable }
) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= retries || !isRetryable(error)) throw error;
      await delay(baseDelayMs * 2 ** attempt + Math.floor(Math.random() * 25));
    }
  }
}
