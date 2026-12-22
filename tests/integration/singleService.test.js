// Single-service mode for free one-service hosts (FEAT-065): the API also
// serves the built SPA, with the headers nginx would otherwise set.
const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');

const ORIGINAL_ENV = process.env;
let clientDir;

function loadApp(extraEnv) {
  let app;
  jest.isolateModules(() => {
    process.env = { ...ORIGINAL_ENV, ...extraEnv };
    app = require('../../server/app');
  });
  process.env = ORIGINAL_ENV;
  return app;
}

beforeAll(() => {
  clientDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-client-'));
  fs.mkdirSync(path.join(clientDir, 'assets'));
  fs.writeFileSync(path.join(clientDir, 'index.html'), '<!doctype html><title>StreetBoardman</title>');
  fs.writeFileSync(path.join(clientDir, 'assets', 'app-abc123.js'), 'console.log(1)');
  fs.writeFileSync(path.join(clientDir, 'favicon.svg'), '<svg/>');
});

afterAll(async () => {
  fs.rmSync(clientDir, { recursive: true, force: true });
  await require('../../server/config/db').$disconnect();
});

describe('Single-service mode (FEAT-065)', () => {
  let app;
  beforeAll(() => {
    app = loadApp({ SERVE_CLIENT_DIR: clientDir });
  });

  it('serves the SPA at / and on every page route, never cached, with the page CSP', async () => {
    for (const url of ['/', '/better/my-bets/SB-123', '/admin/pilot']) {
      // eslint-disable-next-line no-await-in-loop
      const res = await request(app).get(url);
      expect(res.status).toBe(200);
      expect(res.text).toContain('<title>StreetBoardman</title>');
      expect(res.headers['cache-control']).toBe('no-cache');
      expect(res.headers['content-security-policy']).toMatch(/^default-src 'self';/);
      expect(res.headers['content-security-policy']).toContain("frame-ancestors 'none'");
      expect(res.headers['strict-transport-security']).toBeDefined();
    }
  });

  it('caches hashed assets for a year and 404s missing ones instead of returning the page', async () => {
    const asset = await request(app).get('/assets/app-abc123.js');
    expect(asset.status).toBe(200);
    expect(asset.headers['cache-control']).toBe('public, max-age=31536000, immutable');

    const missing = await request(app).get('/assets/app-gone.js');
    expect(missing.status).toBe(404);
    expect(missing.text).not.toContain('<title>StreetBoardman</title>');
  });

  it('keeps the API and health check as JSON', async () => {
    const unknownApi = await request(app).get('/api/no-such-route');
    expect(unknownApi.status).toBe(404);
    expect(unknownApi.headers['content-type']).toMatch(/json/);
    expect(unknownApi.headers['content-security-policy']).toBe("default-src 'none';frame-ancestors 'none'");

    const health = await request(app).get('/health');
    expect(health.body).toMatchObject({ ok: true });
  });

  it('never serves files outside the build folder', async () => {
    const res = await request(app).get('/..%2f..%2fpackage.json');
    expect(res.text).not.toContain('"dependencies"');
    const encoded = await request(app).get('/assets/..%2f..%2findex.html');
    expect(encoded.status).not.toBe(200);
  });
});

describe('Single-service mode off (the default)', () => {
  it('leaves the API JSON-only, as before', async () => {
    const app = loadApp({ SERVE_CLIENT_DIR: '' });
    const res = await request(app).get('/');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/json/);
  });
});
