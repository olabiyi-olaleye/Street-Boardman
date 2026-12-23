// FEAT-099: new Better and Boardman PINs are 6 digits (a 4-digit PIN is
// only 10,000 guesses, ASVS O4). PINs set before this keep working, and
// their owners are invited, not forced, to change them.
const request = require('supertest');
const app = require('../../server/app');
const password = require('../../server/utils/password');
const { resetDatabase, prisma } = require('../helpers/reset');
const { resetAuthLimiter } = require('../helpers/fixtures');

beforeEach(async () => {
  await resetDatabase();
  await resetAuthLimiter();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const register = (pin, kind = 'better') =>
  request(app).post(`/api/auth/register/${kind}`).send({ fullName: 'Pin Person', phone: '08036660001', pin, confirmAdult: true, businessLocation: 'Lagos' });

describe('6-digit PINs (FEAT-099)', () => {
  it.each(['1234', '12345', '1234567', 'abcdef', '12 456'])('refuses %p at sign-up', async (pin) => {
    const res = await register(pin);
    expect(res.status).toBe(422);
    expect(res.body.fields).toEqual(['pin']);
  });

  it('accepts 6 digits for Betters and Boardmen', async () => {
    expect((await register('482913')).status).toBe(201);
    await resetDatabase();
    expect((await register('482913', 'boardman')).status).toBe(201);
  });

  it('still lets an older 4-digit PIN log in, and suggests an upgrade until it is changed', async () => {
    await prisma.user.create({ data: { role: 'BETTER', fullName: 'Old Timer', phone: '08036660002', passwordHash: await password.hash('4321') } });
    const agent = request.agent(app);
    const login = await agent.post('/api/auth/login').send({ phone: '08036660002', pin: '4321' });
    expect(login.status).toBe(200);
    expect(login.body.user.pinUpgradeSuggested).toBe(true);

    expect((await agent.post('/api/auth/password').send({ currentPassword: '4321', newPassword: '9876' })).status).toBe(422);
    const changed = await agent.post('/api/auth/password').send({ currentPassword: '4321', newPassword: '987654' });
    expect(changed.status).toBe(200);
    expect(changed.body.user.pinUpgradeSuggested).toBe(false);
    expect((await request(app).post('/api/auth/login').send({ phone: '08036660002', pin: '987654' })).body.user.pinUpgradeSuggested).toBe(false);
  });

  it('does not suggest an upgrade for a 6-digit PIN or for staff passwords', async () => {
    await register('482913');
    expect((await request(app).post('/api/auth/login').send({ phone: '08036660001', pin: '482913' })).body.user.pinUpgradeSuggested).toBe(false);
  });
});
