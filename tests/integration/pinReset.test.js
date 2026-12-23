// Forgot PIN by SMS code (FEAT-100, ASVS O7).
const request = require('supertest');
const app = require('../../server/app');
const smsProvider = require('../../server/services/smsProvider');
const { resetDatabase, prisma } = require('../helpers/reset');
const { resetAuthLimiter, fundedBetter, staffAgent } = require('../helpers/fixtures');

let sent;
beforeEach(async () => {
  await resetDatabase();
  await resetAuthLimiter();
  sent = [];
  jest.spyOn(smsProvider, 'sendOtp').mockImplementation(async (phone, code) => {
    sent.push({ phone, code });
    return { success: true, provider: 'test' };
  });
});

afterEach(() => jest.restoreAllMocks());

afterAll(async () => {
  await prisma.$disconnect();
});

const phoneOf = async (userId) => (await prisma.user.findUnique({ where: { id: userId } })).phone;
const ask = (phone) => request(app).post('/api/auth/pin-reset/request').send({ phone });
const confirm = (phone, code, newPin = '654321') => request(app).post('/api/auth/pin-reset/confirm').send({ phone, code, newPin });

describe('Forgot PIN (FEAT-100)', () => {
  it('resets the PIN with the texted code, ends old sessions, and is audited', async () => {
    const b = await fundedBetter(100);
    const phone = await phoneOf(b.userId);
    expect((await b.agent.get('/api/users/me')).status).toBe(200);

    const res = await ask(phone);
    expect(res.status).toBe(202);
    expect(res.body).toEqual({ sent: true, demoMode: true });
    expect(sent).toHaveLength(1);
    expect(JSON.stringify(res.body)).not.toContain(sent[0].code);

    expect((await confirm(phone, sent[0].code)).status).toBe(200);
    expect((await b.agent.get('/api/users/me')).status).toBe(401);
    expect((await request(app).post('/api/auth/login').send({ phone, pin: '123456' })).status).toBe(401);
    expect((await request(app).post('/api/auth/login').send({ phone, pin: '654321' })).status).toBe(200);
    expect(await prisma.auditLog.count({ where: { action: 'PIN_RESET', entityId: b.userId } })).toBe(1);

    // The code works once.
    expect((await confirm(phone, sent[0].code, '111222')).status).toBe(400);
  });

  it('answers the same for unknown numbers, staff, and repeat requests', async () => {
    const b = await fundedBetter(100);
    const phone = await phoneOf(b.userId);
    const staff = await staffAgent('SUPPORT');
    const staffPhone = await phoneOf(staff.userId);

    const answers = [await ask(phone), await ask(phone), await ask('08099990000'), await ask(staffPhone)];
    for (const a of answers) {
      expect(a.status).toBe(202);
      expect(a.body).toEqual({ sent: true, demoMode: true });
    }
    // Only the first request for the real Better sent a text.
    expect(sent.map((s) => s.phone)).toEqual([phone]);
  });

  it('gives one message for a wrong code, an unknown number or a staff account', async () => {
    const b = await fundedBetter(100);
    const phone = await phoneOf(b.userId);
    await ask(phone);
    const wrong = await confirm(phone, sent[0].code === '000000' ? '111111' : '000000');
    const unknown = await confirm('08099990000', '123456');
    const staffPhone = await phoneOf((await staffAgent('SUPPORT')).userId);
    const staff = await confirm(staffPhone, '123456');
    for (const r of [wrong, unknown, staff]) {
      expect(r.status).toBe(400);
      expect(r.body.error).toBe('That code is wrong or has expired. Request a new one.');
    }
  });

  it('needs a 6-digit new PIN, and unlocks an account locked by wrong guesses', async () => {
    const b = await fundedBetter(100);
    const phone = await phoneOf(b.userId);
    await prisma.user.update({ where: { id: b.userId }, data: { failedLoginCount: 5, lockedUntil: new Date(Date.now() + 15 * 60000) } });
    await ask(phone);
    const short = await confirm(phone, sent[0].code, '4321');
    expect(short.status).toBe(422);
    expect(short.body.fields).toEqual(['newPin']);
    expect((await confirm(phone, sent[0].code, '246810')).status).toBe(200);
    expect((await request(app).post('/api/auth/login').send({ phone, pin: '246810' })).status).toBe(200);
  });

  it('stops after 5 wrong codes', async () => {
    const b = await fundedBetter(100);
    const phone = await phoneOf(b.userId);
    await ask(phone);
    const bad = sent[0].code === '999999' ? '888888' : '999999';
    for (let i = 0; i < 5; i += 1) await confirm(phone, bad);
    await resetAuthLimiter();
    expect((await confirm(phone, sent[0].code)).status).toBe(400);
  });
});
