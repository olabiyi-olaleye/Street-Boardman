// In-app pilot feedback (FEAT-066).
const request = require('supertest');
const app = require('../../server/app');
const { resetDatabase, prisma } = require('../helpers/reset');
const { resetAuthLimiter, staffAgent, approvedBoardman, fundedBetter } = require('../helpers/fixtures');
const privacyService = require('../../server/services/privacyService');

beforeEach(async () => {
  await resetDatabase();
  await resetAuthLimiter();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const send = (agent, body) => agent.post('/api/feedback').send(body);

describe('Sending feedback (FEAT-066)', () => {
  it('saves what any signed-in user says, with their role and the screen they were on', async () => {
    const better = await fundedBetter();
    const bm = await approvedBoardman();

    const res = await send(better.agent, { message: '  I could not find where my winnings went  ', page: '/better/my-bets' });
    expect(res.status).toBe(201);
    expect((await send(bm.agent, { message: 'Result form is confusing', page: '/boardman' })).status).toBe(201);

    const rows = await prisma.feedback.findMany({ orderBy: { createdAt: 'asc' } });
    expect(rows.map(({ userId, role, page, message }) => ({ userId, role, page, message }))).toEqual([
      { userId: better.userId, role: 'BETTER', page: '/better/my-bets', message: 'I could not find where my winnings went' },
      { userId: bm.userId, role: 'BOARDMAN', page: '/boardman', message: 'Result form is confusing' },
    ]);
  });

  it('rejects empty, oversized and malformed feedback, and anonymous callers', async () => {
    const better = await fundedBetter();
    expect((await send(better.agent, { message: '  ', page: '/better' })).status).toBe(422);
    expect((await send(better.agent, { message: 'x'.repeat(2001), page: '/better' })).status).toBe(422);
    // Only a path: no query strings, no full URLs, no script.
    for (const page of ['/better?token=abc', 'https://evil.example/', 'javascript:alert(1)', '']) {
      // eslint-disable-next-line no-await-in-loop
      expect((await send(better.agent, { message: 'Something broke', page })).status).toBe(422);
    }
    expect((await send(request(app), { message: 'Something broke', page: '/' })).status).toBe(401);
    expect(await prisma.feedback.count()).toBe(0);
  });

  it('caps feedback at 10 an hour per user', async () => {
    const better = await fundedBetter();
    for (let i = 0; i < 10; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      expect((await send(better.agent, { message: `Note ${i}`, page: '/better' })).status).toBe(201);
    }
    const eleventh = await send(better.agent, { message: 'One more', page: '/better' });
    expect(eleventh.status).toBe(429);
    expect(eleventh.body.error).toMatch(/a lot of feedback/);
  });
});

describe('Reading feedback (FEAT-066)', () => {
  it('lists feedback newest first for staff, with who sent it, filterable and exportable', async () => {
    const support = await staffAgent('SUPPORT');
    const better = await fundedBetter();
    const bm = await approvedBoardman();
    await send(better.agent, { message: 'Deposit button hidden on my phone', page: '/better/wallet' });
    await send(bm.agent, { message: 'Need a way to edit a competition', page: '/boardman/competitions' });

    const res = await support.agent.get('/api/admin/feedback');
    expect(res.status).toBe(200);
    expect(res.body.page.total).toBe(2);
    expect(res.body.feedback[0]).toMatchObject({ role: 'BOARDMAN', page: '/boardman/competitions', user: { fullName: 'Bola Boardman' } });
    // Staff see users through the allow-list, never secrets.
    expect(res.body.feedback[0].user.passwordHash).toBeUndefined();
    expect(res.body.feedback[0].user.pinHash).toBeUndefined();

    const betters = await support.agent.get('/api/admin/feedback?role=BETTER');
    expect(betters.body.feedback.map((f) => f.message)).toEqual(['Deposit button hidden on my phone']);
    const search = await support.agent.get('/api/admin/feedback?q=deposit');
    expect(search.body.page.total).toBe(1);

    const csv = await support.agent.get('/api/admin/feedback?format=csv');
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.text).toContain('Need a way to edit a competition');
    expect(await prisma.auditLog.count({ where: { action: 'DATA_EXPORTED', entityType: 'feedback' } })).toBe(1);
  });

  it('is for staff only', async () => {
    const better = await fundedBetter();
    expect((await better.agent.get('/api/admin/feedback')).status).toBe(403);
  });
});

describe('Feedback and personal data (FEAT-066, NDPA)', () => {
  it('is in the sender\'s data export', async () => {
    const better = await fundedBetter();
    await send(better.agent, { message: 'Love the bet ticket', page: '/better/my-bets' });
    const res = await better.agent.get('/api/users/me/export');
    expect(res.body.feedback).toEqual([expect.objectContaining({ page: '/better/my-bets', message: 'Love the bet ticket' })]);
  });

  it('is deleted with the account', async () => {
    const agent = request.agent(app);
    const reg = await agent.post('/api/auth/register/better').send({ fullName: 'Leaving Soon', phone: '09111111111', pin: '123456', confirmAdult: true });
    await send(agent, { message: 'My name is Leaving Soon, call me', page: '/better' });
    expect((await agent.post('/api/users/me/delete').send({ pin: '123456', confirm: 'DELETE' })).status).toBe(200);
    expect(await prisma.feedback.count({ where: { userId: reg.body.user.id } })).toBe(0);
  });

  it('is kept for a year at most', async () => {
    const better = await fundedBetter();
    await send(better.agent, { message: 'Old note', page: '/better' });
    await send(better.agent, { message: 'Recent note', page: '/better' });
    const now = new Date();
    const overAYearAgo = new Date(now.getTime() - (privacyService.FEEDBACK_RETENTION_DAYS + 1) * 24 * 3600 * 1000);
    await prisma.feedback.updateMany({ where: { message: 'Old note' }, data: { createdAt: overAYearAgo } });

    expect((await privacyService.runRetention({ now })).feedbackDeleted).toBe(1);
    expect((await prisma.feedback.findMany()).map((f) => f.message)).toEqual(['Recent note']);
  });

  // The Feedback screen tells users "12 months" (FEAT-093): change both together.
  it('matches the 12 months promised on the Feedback screen', () => {
    expect(privacyService.FEEDBACK_RETENTION_DAYS).toBe(365);
  });
});
