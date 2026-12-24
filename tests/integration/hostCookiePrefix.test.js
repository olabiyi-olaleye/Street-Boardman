// ASVS O10: wherever session cookies are Secure (production, or
// SameSite=None), they carry the __Host- prefix, so the browser only
// accepts them from this exact host over HTTPS, with Path=/ and no Domain.
// Set before anything loads config/env.js: each test file gets its own
// module registry, so this app instance runs with Secure cookies.
process.env.COOKIE_SAME_SITE = 'none';

const request = require('supertest');
const app = require('../../server/app');
const { resetDatabase, prisma } = require('../helpers/reset');
const { resetAuthLimiter } = require('../helpers/fixtures');

beforeEach(async () => {
  await resetDatabase();
  await resetAuthLimiter();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const register = () =>
  request(app).post('/api/auth/register/better').send({ fullName: 'Host Cookie', phone: '08036670001', pin: '123456', confirmAdult: true });

// name -> the raw Set-Cookie line that sets (not clears) it
function setCookies(res) {
  const out = {};
  for (const line of res.headers['set-cookie'] || []) {
    const [pair] = line.split(';');
    const [name, value] = pair.split('=');
    if (value) out[name] = { value, line };
  }
  return out;
}

describe('__Host- session cookies (ASVS O10)', () => {
  it('sets prefixed, Secure, Path=/ cookies with no Domain, and clears the old names', async () => {
    const res = await register();
    expect(res.status).toBe(201);
    const set = setCookies(res);
    expect(Object.keys(set).sort()).toEqual(['__Host-sb_access', '__Host-sb_refresh']);
    for (const { line } of Object.values(set)) {
      expect(line).toMatch(/; Secure/);
      expect(line).toMatch(/; Path=\//);
      expect(line).not.toMatch(/Domain=/i);
      expect(line).toMatch(/; HttpOnly/);
    }
    const cleared = res.headers['set-cookie'].filter((l) => /^sb_(access|refresh)=;/.test(l));
    expect(cleared).toHaveLength(2);
  });

  it('authenticates, refreshes and logs out with the prefixed names only', async () => {
    const set = setCookies(await register());
    const access = `__Host-sb_access=${set['__Host-sb_access'].value}`;
    const refreshCookie = `__Host-sb_refresh=${set['__Host-sb_refresh'].value}`;

    expect((await request(app).get('/api/users/me').set('Cookie', [access])).status).toBe(200);
    // The same token under the old name is ignored.
    expect((await request(app).get('/api/users/me').set('Cookie', [`sb_access=${set['__Host-sb_access'].value}`])).status).toBe(401);

    const refreshed = await request(app).post('/api/auth/refresh').set('Cookie', [refreshCookie]);
    expect(refreshed.status).toBe(200);
    expect(Object.keys(setCookies(refreshed)).sort()).toEqual(['__Host-sb_access', '__Host-sb_refresh']);

    const out = await request(app).post('/api/auth/logout').set('Cookie', [access, refreshCookie]);
    expect(out.status).toBe(200);
    expect(out.headers['set-cookie'].join('\n')).toMatch(/^__Host-sb_access=;/m);
    expect((await request(app).post('/api/auth/refresh').set('Cookie', [refreshCookie])).status).toBe(401);
  });
});
