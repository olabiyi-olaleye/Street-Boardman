import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { api } from './client';

vi.mock('../errorTracking.js', () => ({ captureException: vi.fn() }));

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

let fetchMock;
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const calls = () => fetchMock.mock.calls.map(([url, opts]) => `${opts.method} ${url}`);

describe('api client session renewal (FEAT-075)', () => {
  it('renews an expired session once and retries the request', async () => {
    fetchMock
      .mockResolvedValueOnce(json(401, { error: 'Not authenticated' }))
      .mockResolvedValueOnce(json(200, { user: {} }))
      .mockResolvedValueOnce(json(200, { wallet: { balance: '50' } }));

    await expect(api.get('/wallet/me')).resolves.toEqual({ wallet: { balance: '50' } });
    expect(calls()).toEqual(['GET /api/wallet/me', 'POST /api/auth/refresh', 'GET /api/wallet/me']);
  });

  it('shows the original error when the refresh is refused (logged out for real)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(401, { error: 'Not authenticated' }))
      .mockResolvedValueOnce(json(401, { error: 'Session expired, please log in again' }));

    await expect(api.get('/users/me')).rejects.toThrow('Not authenticated');
    expect(calls()).toEqual(['GET /api/users/me', 'POST /api/auth/refresh']);
  });

  it('never renews on /auth routes, so a wrong PIN shows its own error', async () => {
    fetchMock.mockResolvedValueOnce(json(401, { error: 'Invalid phone or PIN' }));

    await expect(api.post('/auth/login', { phone: '0', pin: '1' })).rejects.toThrow('Invalid phone or PIN');
    expect(calls()).toEqual(['POST /api/auth/login']);
  });

  it('shares one refresh between requests that expire together', async () => {
    let releaseRefresh;
    fetchMock.mockImplementation((url) => {
      if (url === '/api/auth/refresh') return new Promise((r) => { releaseRefresh = () => r(json(200, {})); });
      const seen = fetchMock.mock.calls.filter(([u]) => u === url).length;
      return Promise.resolve(seen === 1 ? json(401, {}) : json(200, { ok: url }));
    });

    const both = Promise.all([api.get('/wallet/me'), api.get('/bets/me')]);
    await vi.waitFor(() => expect(releaseRefresh).toBeTypeOf('function'));
    releaseRefresh();
    await expect(both).resolves.toEqual([{ ok: '/api/wallet/me' }, { ok: '/api/bets/me' }]);
    expect(calls().filter((c) => c.endsWith('/auth/refresh'))).toHaveLength(1);
  });
});
