// Platform money limits by verification tier (FEAT-096). resetDatabase()
// sets them out of the way for other suites; here they go back to the
// defaults (₦50,000 deposits a day and ₦20,000 a stake unverified;
// ₦500,000 deposits and ₦200,000 withdrawals a day verified).
const { resetDatabase, prisma } = require('../helpers/reset');
const { resetAuthLimiter, fundedBetter, approvedBoardman, openCompetition, staffAgent } = require('../helpers/fixtures');
const settingsService = require('../../server/services/settingsService');

beforeEach(async () => {
  await resetDatabase();
  await resetAuthLimiter();
  await prisma.systemSetting.deleteMany({ where: { key: { in: settingsService.LIMIT_KEYS } } });
  settingsService.clearLimitSettingsCache();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const deposit = (agent, amount) => agent.post('/api/deposits/demo').send({ amount });
const withdraw = (agent, amount) =>
  agent.post('/api/withdrawals').send({ amount, pin: '123456', destination: { bankName: 'GTBank', accountNumber: '0123456789', accountName: 'Ada' } });

describe('unverified (TIER_0) users', () => {
  it('can deposit up to ₦50,000 in 24 hours', async () => {
    const b = await fundedBetter(0);
    expect((await deposit(b.agent, 30000)).status).toBe(201);
    const over = await deposit(b.agent, 25000);
    expect(over.status).toBe(403);
    expect(over.body).toMatchObject({ code: 'PLATFORM_LIMIT' });
    expect(over.body.error).toContain('₦20,000 left today');
    expect((await deposit(b.agent, 20000)).status).toBe(201);
  });

  it('lets only one of two simultaneous deposits through when both would not fit', async () => {
    const b = await fundedBetter(0);
    const results = await Promise.all([deposit(b.agent, 30000), deposit(b.agent, 30000)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 403]);
    expect(await prisma.deposit.count({ where: { userId: b.userId } })).toBe(1);
  });

  it('can stake at most ₦20,000 on one bet', async () => {
    const bm = await approvedBoardman();
    const competition = await openCompetition(bm);
    const b = await fundedBetter(45000);
    const bet = (stake) => b.agent.post('/api/bets').send({ betOptionId: competition.betOptions[0].id, stake });
    const over = await bet(20001);
    expect(over.status).toBe(403);
    expect(over.body.code).toBe('PLATFORM_LIMIT');
    expect((await bet(20000)).status).toBe(201);
  });
});

describe('verified (TIER_1) users', () => {
  it('have higher deposit limits and no per-bet cap', async () => {
    const bm = await approvedBoardman();
    const competition = await openCompetition(bm);
    const b = await fundedBetter(0);
    await prisma.user.update({ where: { id: b.userId }, data: { kycTier: 'TIER_1' } });
    expect((await deposit(b.agent, 400000)).status).toBe(201);
    expect((await deposit(b.agent, 100001)).status).toBe(403);
    expect((await b.agent.post('/api/bets').send({ betOptionId: competition.betOptions[0].id, stake: 50000 })).status).toBe(201);
  });

  it('can withdraw up to ₦200,000 in 24 hours, not counting rejected requests', async () => {
    const b = await fundedBetter(0);
    await prisma.user.update({ where: { id: b.userId }, data: { kycTier: 'TIER_1' } });
    await deposit(b.agent, 400000);
    const first = await withdraw(b.agent, 150000);
    expect(first.status).toBe(201);
    expect((await withdraw(b.agent, 60000)).status).toBe(403);

    const staff = (await staffAgent('FINANCE')).agent;
    expect((await staff.patch(`/api/admin/withdrawals/${first.body.withdrawal.id}/reject`).send({})).status).toBe(200);
    expect((await withdraw(b.agent, 200000)).status).toBe(201);
  });
});

describe('changing the limits', () => {
  it('takes effect at once when staff save new amounts', async () => {
    const bm = await approvedBoardman();
    const competition = await openCompetition(bm);
    const b = await fundedBetter(45000);
    const bet = () => b.agent.post('/api/bets').send({ betOptionId: competition.betOptions[0].id, stake: 25000 });
    expect((await bet()).status).toBe(403);

    const admin = (await staffAgent('SUPER_ADMIN')).agent;
    const saved = await admin.patch('/api/admin/settings').send({ tier0MaxStakeNgn: 30000 });
    expect(saved.status).toBe(200);
    expect(saved.body.settings.tier0MaxStakeNgn).toBe(30000);
    expect((await bet()).status).toBe(201);
    expect(await prisma.auditLog.count({ where: { action: 'SETTING_UPDATED', entityId: 'tier0MaxStakeNgn' } })).toBe(1);
  });
});

// Regression: minimumBetters was missing from updateSettingsSchema, so zod
// dropped it and the admin's change was silently never saved.
describe('minimum betters setting', () => {
  it('is saved when staff change it', async () => {
    const admin = (await staffAgent('SUPER_ADMIN')).agent;
    const saved = await admin.patch('/api/admin/settings').send({ minimumBetters: 4 });
    expect(saved.status).toBe(200);
    expect(saved.body.settings.minimumBetters).toBe(4);
    expect((await admin.patch('/api/admin/settings').send({ minimumBetters: 0 })).status).toBe(422);
  });
});

// FEAT-097: ID check before more money comes in, not only before it leaves.
describe('ID check above ₦50,000 total deposits', () => {
  it('asks an unverified user to verify once total deposits would pass ₦50,000', async () => {
    const b = await fundedBetter(0);
    expect((await deposit(b.agent, 30000)).status).toBe(201);
    // A day later the daily limit has room again; the lifetime total doesn't.
    await prisma.deposit.updateMany({ where: { userId: b.userId }, data: { createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000) } });
    const res = await deposit(b.agent, 25000);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('KYC_REQUIRED');
    expect((await deposit(b.agent, 20000)).status).toBe(201);

    await b.agent.post('/api/users/me/kyc/verify').send({ idType: 'BVN', value: '12345678901' });
    expect((await deposit(b.agent, 25000)).status).toBe(201);
  });
});
