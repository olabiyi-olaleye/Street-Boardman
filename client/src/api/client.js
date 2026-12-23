import { captureException } from '../errorTracking.js';

// `credentials: 'include'` is what lets the browser send/receive the
// httpOnly session cookies the backend sets — without it, every request
// would look logged-out.
function send(path, method, body) {
  return fetch(`/api${path}`, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}

// The access cookie lives 15 minutes, the refresh cookie 7 days. Nothing
// renewed it, so every tester was sent back to log in each quarter hour
// (FEAT-075). Requests that get a 401 at the same moment share one refresh
// call: the server rotates the refresh cookie on each use.
let refreshing = null;
function renewSession() {
  refreshing ??= send('/auth/refresh', 'POST')
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => { refreshing = null; });
  return refreshing;
}

// /auth/* returns 401 for a wrong PIN or a dead refresh token; retrying
// those would hide the real error or loop.
const canRenew = (path) => !path.startsWith('/auth/');

async function request(path, { method = 'GET', body } = {}) {
  let res = await send(path, method, body);
  if (res.status === 401 && canRenew(path) && (await renewSession())) {
    res = await send(path, method, body);
  }

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    // Same ID as the server's log line and Sentry event (TASK-041/042).
    err.requestId = res.headers.get('x-request-id');
    // Inputs the server rejected (FEAT-091), for aria-invalid.
    err.fields = data?.fields || [];
    // Machine-readable reason, e.g. KYC_REQUIRED (FEAT-097).
    err.code = data?.code;
    // 4xx is the user's input being rejected — expected. 5xx is a bug.
    if (res.status >= 500) {
      captureException(err, { requestId: err.requestId, status: res.status, method, path });
    }
    throw err;
  }
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
};
