// FEAT-108: an account is signed in on one device at a time. A completed
// login ends every session issued before it.
const request = require('supertest');
const { generate: totpGenerate } = require('@otplib/totp');
const app = require('../../server/app');
const mfaService = require('../../server/services/mfaService');
const password = require('../../server/utils/password');
const { base32Plugin, cryptoPlugin } = require('../../server/utils/totpPlugins');
const { resetDatabase, prisma } = require('../helpers/reset');
const { resetAuthLimiter } = require('../helpers/fixtures');

// TOTP codes are single-use per 30 s step; pin the clock and step it per code.
const STEP_MS = 30000;
let clockMs;
const nextCode = (secret) => {
  clockMs += STEP_MS;
  return totpGenerate({ secret, crypto: cryptoPlugin, base32: base32Plugin, epoch: Math.floor(clockMs / 1000) });
};

beforeEach(async () => {
  await resetDatabase();
  await resetAuthLimiter();
  clockMs = Math.floor(Date.now() / STEP_MS) * STEP_MS + STEP_MS / 2;
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const PHONE = '08036680001';

async function phoneLogin(phone = PHONE, pin = '123456') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ phone, pin });
  return { agent, res };
}

describe('One device at a time (FEAT-108)', () => {
  it('logging in on a second phone signs the first one out', async () => {
    await request(app).post('/api/auth/register/better').send({ fullName: 'Two Phones', phone: PHONE, pin: '123456', confirmAdult: true });

    const first = await phoneLogin();
    expect(first.res.status).toBe(200);
    expect((await first.agent.get('/api/users/me')).status).toBe(200);

    const second = await phoneLogin();
    expect(second.res.status).toBe(200);

    expect((await first.agent.get('/api/users/me')).status).toBe(401);
    // The old refresh cookie can't bring it back either.
    expect((await first.agent.post('/api/auth/refresh')).status).toBe(401);
    expect((await second.agent.get('/api/users/me')).status).toBe(200);
  });

  it('a wrong PIN does not sign anyone out', async () => {
    await request(app).post('/api/auth/register/better').send({ fullName: 'Wrong Pin', phone: PHONE, pin: '123456', confirmAdult: true });
    const first = await phoneLogin();

    expect((await phoneLogin(PHONE, '000000')).res.status).toBe(401);
    expect((await first.agent.get('/api/users/me')).status).toBe(200);
  });

  it('for staff with MFA, only a completed code step signs the other device out', async () => {
    const staff = await prisma.user.create({
      data: { role: 'ADMIN', fullName: 'Staff Two', phone: '09200000001', passwordHash: await password.hash('a long staff password'), staffRole: 'SUPPORT' },
    });
    const { secret } = await mfaService.startSetup(staff.id);
    jest.spyOn(Date, 'now').mockImplementation(() => clockMs);
    await mfaService.confirmSetup(staff.id, await nextCode(secret));

    const loginWithCode = async () => {
      const agent = request.agent(app);
      const step1 = await agent.post('/api/auth/login').send({ phone: '09200000001', pin: 'a long staff password' });
      expect(step1.body.mfaRequired).toBe(true);
      return { agent, mfaToken: step1.body.mfaToken };
    };

    const first = await loginWithCode();
    expect((await first.agent.post('/api/auth/mfa/verify').send({ mfaToken: first.mfaToken, code: await nextCode(secret) })).status).toBe(200);
    expect((await first.agent.get('/api/users/me')).status).toBe(200);

    // PIN step alone: the first device stays signed in.
    const second = await loginWithCode();
    expect((await first.agent.get('/api/users/me')).status).toBe(200);

    expect((await second.agent.post('/api/auth/mfa/verify').send({ mfaToken: second.mfaToken, code: await nextCode(secret) })).status).toBe(200);
    expect((await first.agent.get('/api/users/me')).status).toBe(401);
    expect((await second.agent.get('/api/users/me')).status).toBe(200);
  });
});
