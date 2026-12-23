// Request logs record the client IP the app trusts (ASVS O14), so the
// TRUST_PROXY_HOPS setting can be checked from the hosting provider's logs.
const express = require('express');
const request = require('supertest');
const { Writable } = require('stream');
const pino = require('pino');
const pinoHttp = require('pino-http');
const { serializeRequest } = require('../../server/middleware/requestLogger');

function appWith(hops, lines) {
  const sink = new Writable({ write(chunk, _enc, done) { lines.push(JSON.parse(chunk)); done(); } });
  const app = express();
  app.set('trust proxy', hops);
  app.use(pinoHttp({ logger: pino(sink), serializers: { req: serializeRequest } }));
  app.get('/x', (req, res) => res.json({ ok: true }));
  return app;
}

describe('request log clientIp (ASVS O14)', () => {
  it('logs the forwarded client IP when one proxy hop is trusted', async () => {
    const lines = [];
    await request(appWith(1, lines)).get('/x').set('X-Forwarded-For', '203.0.113.9');
    const req = lines.find((l) => l.req).req;
    expect(req.clientIp).toBe('203.0.113.9');
    expect(req.remoteAddress).not.toBe('203.0.113.9');
  });

  it('ignores X-Forwarded-For when no proxy is trusted', async () => {
    const lines = [];
    await request(appWith(0, lines)).get('/x').set('X-Forwarded-For', '203.0.113.9');
    const req = lines.find((l) => l.req).req;
    expect(req.clientIp).not.toBe('203.0.113.9');
    expect(req.clientIp).toBe(req.remoteAddress);
  });
});
