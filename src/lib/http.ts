/**
 * Small fetch wrapper for the public API.
 *
 * Why it exists: the API runs on a free instance that spins down when idle,
 * and the first request afterwards can take 50 s or more. The old code did a
 * bare fetch(), swallowed any failure with console.error and rendered
 * "No projects found" - so a slow, blocked or failing API looked exactly like
 * an empty database. This wrapper:
 *   - waits long enough for a cold start (70 s per attempt),
 *   - retries transient failures (network / timeout / 502-504),
 *   - never retries a POST that may already have been processed,
 *   - throws typed ApiErrors so the UI can say what actually went wrong.
 *
 * No imports on purpose: it is plain TypeScript that can be unit-tested
 * without React or a bundler.
 */

export type ApiErrorKind = 'network' | 'timeout' | 'http' | 'parse';

export class ApiError extends Error {
  kind: ApiErrorKind;
  status?: number;
  body?: unknown;

  constructor(kind: ApiErrorKind, message: string, status?: number, body?: unknown) {
    super(message);
    // Needed when TypeScript targets ES5: restores the prototype chain so
    // `err instanceof ApiError` keeps working.
    Object.setPrototypeOf(this, ApiError.prototype);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.body = body;
  }
}

export interface RequestOptions {
  method?: string;
  /** Serialised as JSON. */
  body?: unknown;
  headers?: Record<string, string>;
  /** Caller cancellation (e.g. component unmounted). Aborts are never retried. */
  signal?: AbortSignal;
  /** Per-attempt timeout. Default 70 s, enough for a free-tier cold start. */
  timeoutMs?: number;
  /** Max retries after the first attempt. Default: one per entry in retryDelaysMs. */
  retries?: number;
  /** Wait before each retry. Default [2 s, 5 s]. */
  retryDelaysMs?: number[];
}

export const DEFAULT_TIMEOUT_MS = 70_000;
export const DEFAULT_RETRY_DELAYS_MS = [2_000, 5_000];

const GATEWAY_STATUSES = [502, 503, 504];

/** Whether a failed attempt is worth repeating. */
export function isRetryable(err: ApiError, method: string): boolean {
  // The proxy answered 502/503/504 itself, so the app never saw the request:
  // safe to repeat for every method.
  if (err.kind === 'http') return GATEWAY_STATUSES.indexOf(err.status ?? 0) !== -1;
  // Otherwise only repeat requests that are safe to send twice.
  return method === 'GET' || method === 'HEAD';
}

/** Turn a DRF error body ({detail} or {field: ["msg"]}) into a readable sentence. */
export function messageFromBody(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const record = body as Record<string, unknown>;
  if (typeof record.detail === 'string') return record.detail;
  const parts: string[] = [];
  Object.keys(record).forEach(key => {
    const value = record[key];
    const list = Array.isArray(value) ? value : [value];
    list.forEach(v => {
      if (typeof v === 'string') parts.push(v);
    });
  });
  return parts.length ? parts.join(' ') : null;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function abortError(): Error {
  const err = new Error('The request was cancelled.');
  err.name = 'AbortError';
  return err;
}

export const isAbortError = (e: unknown): boolean =>
  e instanceof Error && e.name === 'AbortError';

async function attemptOnce<T>(url: string, method: string, opts: RequestOptions): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  const relayAbort = () => controller.abort();
  if (opts.signal) {
    if (opts.signal.aborted) controller.abort();
    else opts.signal.addEventListener('abort', relayAbort, { once: true });
  }

  const hasBody = opts.body !== undefined;
  try {
    const res = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
        ...opts.headers,
      },
      body: hasBody ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });

    const text = await res.text();
    let data: unknown = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        // Not JSON (e.g. a proxy's HTML error page). Only fatal on a 2xx.
        if (res.ok) {
          throw new ApiError('parse', 'The server sent an unexpected response.', res.status);
        }
      }
    }
    if (!res.ok) {
      throw new ApiError(
        'http',
        messageFromBody(data) ?? `The server responded with an error (${res.status}).`,
        res.status,
        data,
      );
    }
    return data as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (timedOut) throw new ApiError('timeout', 'The server took too long to respond.');
    if (opts.signal?.aborted) throw abortError();
    throw new ApiError('network', 'Could not reach the server.');
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', relayAbort);
  }
}

export async function request<T>(url: string, opts: RequestOptions = {}): Promise<T> {
  const method = (opts.method ?? 'GET').toUpperCase();
  const delays = opts.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS;
  const maxRetries = opts.retries ?? delays.length;

  for (let attempt = 0; ; attempt += 1) {
    try {
      return await attemptOnce<T>(url, method, opts);
    } catch (err) {
      if (!(err instanceof ApiError) || attempt >= maxRetries || !isRetryable(err, method)) {
        throw err;
      }
      await sleep(delays[Math.min(attempt, delays.length - 1)] ?? 0, opts.signal);
    }
  }
}

// ── warm-up ───────────────────────────────────────────────────────────────────

/**
 *  ready     - API answered (200, or 404 from an older build without /health/)
 *  degraded  - API answered but reports a problem (e.g. 503 database down)
 *  down      - nothing answered (network error / timeout)
 */
export type ApiHealth = 'ready' | 'degraded' | 'down';

export async function checkHealth(
  baseUrl: string,
  opts: Pick<RequestOptions, 'signal' | 'timeoutMs' | 'retries' | 'retryDelaysMs'> = {},
): Promise<ApiHealth> {
  try {
    await request(`${baseUrl}/health/`, opts);
    return 'ready';
  } catch (err) {
    if (isAbortError(err)) throw err;
    if (err instanceof ApiError && err.kind === 'http') {
      // 404 = reachable but predates the health endpoint: deploy order must not matter.
      return err.status === 404 ? 'ready' : 'degraded';
    }
    return 'down';
  }
}
