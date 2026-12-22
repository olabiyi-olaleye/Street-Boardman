const path = require('path');
const express = require('express');

// Single-service mode (FEAT-065): serve the built SPA from the API process
// with the same headers nginx sets in client/nginx/default.conf.template,
// so moving to a one-service free host doesn't weaken the page's security.
// app.js's helmet CSP ("default-src 'none'") suits JSON, not a page, so the
// page policy below replaces it on these responses only.
const PAGE_CSP = [
  "default-src 'self'",
  "connect-src 'self' https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://*.ingest.de.sentry.io",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

function serveClient(dir) {
  const router = express.Router();
  const pageHeaders = (res) => res.set('Content-Security-Policy', PAGE_CSP);

  // Content-hashed build output never changes under the same name.
  router.use(
    '/assets',
    express.static(path.join(dir, 'assets'), {
      immutable: true,
      maxAge: '365d',
      fallthrough: false,
    })
  );

  router.use(
    express.static(dir, {
      index: false,
      setHeaders: (res) => {
        pageHeaders(res);
        res.set('Cache-Control', 'no-cache');
      },
    })
  );

  // SPA routing: unknown page paths get index.html, never cached, so users
  // don't get stuck on an old build's asset hashes. /api and /health keep
  // their JSON 404s.
  router.get(/^\/(?!api\/|api$|health$).*/, (req, res) => {
    pageHeaders(res);
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(dir, 'index.html'));
  });

  return router;
}

module.exports = serveClient;
