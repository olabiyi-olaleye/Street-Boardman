// FEAT-107 (ASVS O13): every PIN or password change texts the registered
// phone. Whoever made the change is already signed in, so an in-app notice
// alone would never reach a real owner whose account was taken over.
const request = require('supertest');
const app = require('../../server/app');
const smsProvider = require('../../server/services/smsProvider');
const notificationService = require('../../server/services/notificationService');
const authService = require('../../server/services/authService');
const { resetDatabase, prisma } = require('../helpers/reset');
const { resetAuthLimiter, fundedBetter, staffAgent } = require('../helpers/fixtures');

let codes;
let texts;

beforeEach(async () => {
  await resetDatabase();
  await resetAuthLimiter();
  codes = [];
  texts = [];
  jest.spyOn(smsProvider, 'sendOtp').mockImplementation(async (phone, code) => {
    codes.push({ phone, code });
  });
  jest.spyOn(smsProvider, 'sendSms').mockImplementation(async (phone, message) => {
    texts.push({ phone, message });
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const phoneOf = async (userId) => (await prisma.user.findUnique({ where: { id: userId } })).phone;
const changedNotices = (userId) => prisma.notification.findMany({ where: { userId, type: 'CREDENTIAL_CHANGED' } });

describe('Credential-changed text (FEAT-107)', () => {
  it('texts the phone after a Better changes their PIN', async () => {
    const b = await fundedBetter(100);
    const phone = await phoneOf(b.userId);

    const res = await b.agent.post('/api/auth/password').send({ currentPassword: '123456', newPassword: '654321' });
    expect(res.status).toBe(200);

    const notices = await changedNotices(b.userId);
    expect(notices).toHaveLength(1);
    expect(notices[0].message).toContain('your PIN was just changed');

    await notificationService.sendPending();
    expect(texts).toEqual([{ phone, message: notices[0].message }]);
  });

  it('texts the phone after a Forgot-PIN reset', async () => {
    const b = await fundedBetter(100);
    const phone = await phoneOf(b.userId);

    await request(app).post('/api/auth/pin-reset/request').send({ phone });
    const res = await request(app).post('/api/auth/pin-reset/confirm').send({ phone, code: codes[0].code, newPin: '654321' });
    expect(res.status).toBe(200);

    const notices = await changedNotices(b.userId);
    expect(notices).toHaveLength(1);
    await notificationService.sendPending();
    expect(texts.map((t) => t.phone)).toEqual([phone]);
  });

  it('says "password" to staff', async () => {
    const s = await staffAgent('SUPPORT');
    await authService.changePassword(s.userId, '123456', 'a much longer staff passphrase');
    const [notice] = await changedNotices(s.userId);
    expect(notice.message).toContain('your password was just changed');
  });

  it('sends one text per change, and none when the change fails', async () => {
    const b = await fundedBetter(100);

    expect((await b.agent.post('/api/auth/password').send({ currentPassword: '000000', newPassword: '654321' })).status).toBe(401);
    expect(await changedNotices(b.userId)).toHaveLength(0);

    await authService.changePassword(b.userId, '123456', '654321');
    await authService.changePassword(b.userId, '654321', '777888');
    expect(await changedNotices(b.userId)).toHaveLength(2);
  });

  it('never puts a link or a code in the text', () => {
    for (const staff of [false, true]) {
      const message = notificationService.messages.credentialChanged({ staff });
      expect(message).not.toMatch(/https?:|www\.|\d{4,}/);
    }
  });
});
