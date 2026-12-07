import { ApiError, checkHealth, messageFromBody, request } from './http';

const reply = (status: number, body: unknown) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
});

const FAST = { retryDelaysMs: [0, 0] };
let calls: number;
const setFetch = (impl: (n: number) => unknown) => {
  calls = 0;
  (global as any).fetch = jest.fn(async () => impl(calls++));
};
afterEach(() => { delete (global as any).fetch; });

describe('request', () => {
  it('returns parsed JSON', async () => {
    setFetch(() => reply(200, { ok: 1 }));
    await expect(request('/x', FAST)).resolves.toEqual({ ok: 1 });
  });

  it('retries a GET through 503s (cold start) and then succeeds', async () => {
    setFetch(n => (n < 2 ? reply(503, 'Service Unavailable') : reply(200, { results: [] })));
    await expect(request('/x', FAST)).resolves.toEqual({ results: [] });
    expect(calls).toBe(3);
  });

  it('gives up after the retries and surfaces the error', async () => {
    setFetch(() => reply(503, 'nope'));
    await expect(request('/x', FAST)).rejects.toMatchObject({ kind: 'http', status: 503 });
    expect(calls).toBe(3);
  });

  it('retries a GET on network failure', async () => {
    setFetch(n => { if (n === 0) throw new TypeError('Failed to fetch'); return reply(200, {}); });
    await expect(request('/x', FAST)).resolves.toEqual({});
  });

  it('does not retry a POST on a network error (it may have been processed)', async () => {
    setFetch(() => { throw new TypeError('Failed to fetch'); });
    await expect(request('/x', { ...FAST, method: 'POST', body: {} })).rejects.toMatchObject({ kind: 'network' });
    expect(calls).toBe(1);
  });

  it('retries a POST on a gateway 503 (the app never saw it)', async () => {
    setFetch(n => (n === 0 ? reply(503, 'x') : reply(201, {})));
    await expect(request('/x', { ...FAST, method: 'POST', body: {} })).resolves.toEqual({});
    expect(calls).toBe(2);
  });

  it('does not retry client errors and exposes the DRF message', async () => {
    setFetch(() => reply(400, { message: ['Message must be at least 10 characters.'] }));
    const err: any = await request('/x', { ...FAST, method: 'POST', body: {} }).catch(e => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.message).toBe('Message must be at least 10 characters.');
    expect(calls).toBe(1);
  });

  it('reports invalid JSON on a 200 as a parse error', async () => {
    setFetch(() => reply(200, '<html>oops</html>'));
    await expect(request('/x', { retries: 0 })).rejects.toMatchObject({ kind: 'parse' });
  });

  it('times out with a typed error', async () => {
    (global as any).fetch = jest.fn((_u: string, init: { signal: AbortSignal }) =>
      new Promise((_res, rej) => init.signal.addEventListener('abort', () => rej(new Error('aborted')))));
    await expect(request('/x', { timeoutMs: 10, retries: 0 })).rejects.toMatchObject({ kind: 'timeout' });
  });
});

describe('messageFromBody', () => {
  it('reads detail and field errors', () => {
    expect(messageFromBody({ detail: 'Not found.' })).toBe('Not found.');
    expect(messageFromBody({ email: ['Enter a valid email.'] })).toBe('Enter a valid email.');
    expect(messageFromBody(null)).toBeNull();
  });
});

describe('checkHealth', () => {
  const opts = { retries: 0 };
  it('ready on 200', async () => { setFetch(() => reply(200, { status: 'ok' })); expect(await checkHealth('/api', opts)).toBe('ready'); });
  it('ready on 404 (older API build)', async () => { setFetch(() => reply(404, { detail: 'x' })); expect(await checkHealth('/api', opts)).toBe('ready'); });
  it('degraded on 503 (database down)', async () => { setFetch(() => reply(503, { status: 'degraded' })); expect(await checkHealth('/api', opts)).toBe('degraded'); });
  it('down when unreachable', async () => { setFetch(() => { throw new TypeError('x'); }); expect(await checkHealth('/api', opts)).toBe('down'); });
});
