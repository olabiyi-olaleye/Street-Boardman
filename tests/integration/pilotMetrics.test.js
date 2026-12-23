// Pilot funnel and activity counts for the Admin (FEAT-064).
const request = require('supertest');
const app = require('../../server/app');
const { resetDatabase, prisma } = require('../helpers/reset');
const { resetAuthLimiter, nextPhone, staffAgent, approvedBoardman, fundedBetter, openCompetition } = require('../helpers/fixtures');

beforeEach(async () => {
  await resetDatabase();
  await resetAuthLimiter();
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function registeredBetter() {
  const agent = request.agent(app);
  await agent.post('/api/auth/register/better').send({ fullName: 'Signed Up Only', phone: nextPhone('0970'), pin: '123456', confirmAdult: true });
}

async function pendingBoardman() {
  await request(app)
    .post('/api/auth/register/boardman')
    .send({ fullName: 'Pending Boardman', phone: nextPhone('0980'), pin: '123456', confirmAdult: true, businessLocation: 'Ibadan' });
}

describe('Pilot metrics (FEAT-064)', () => {
  it('shows how far Betters and Boardmen get, step by step', async () => {
    const support = await staffAgent('SUPPORT');
    const active = await approvedBoardman();
    await approvedBoardman(); // approved, never created a competition
    await pendingBoardman();
    const competition = await openCompetition(active);

    await registeredBetter(); // signed up, stopped there
    await fundedBetter(); // deposited, never bet
    const once = await fundedBetter();
    const regular = await fundedBetter();
    await once.agent.post('/api/bets').send({ betOptionId: competition.betOptions[0].id, stake: 500 });
    await regular.agent.post('/api/bets').send({ betOptionId: competition.betOptions[0].id, stake: 500 });
    await regular.agent.post('/api/bets').send({ betOptionId: competition.betOptions[1].id, stake: 500 });

    // Support staff can see it: it's counts only.
    const res = await support.agent.get('/api/admin/pilot-metrics');
    expect(res.status).toBe(200);
    const { metrics } = res.body;
    expect(metrics.betters).toEqual({ signedUp: 4, deposited: 3, placedBet: 2, placedRepeatBets: 1 });
    expect(metrics.boardmen).toEqual({ applied: 3, approved: 2, createdCompetition: 1, completedCompetition: 0 });
    expect(metrics.activity.last7Days).toEqual({
      newBetters: 4, newBoardmen: 3, activeBetters: 2, betsPlaced: 3, competitionsCreated: 1, disputesOpened: 0,
    });
    expect(metrics.activity.last30Days.betsPlaced).toBe(3);
    // No names, phones or ids: nothing in the response identifies a person.
    expect(JSON.stringify(metrics)).not.toMatch(/Signed Up Only|Ada Better|Bola Boardman|09[0-9]{9}/);
  });

  it('counts activity only inside each window, and leaves staff out', async () => {
    const support = await staffAgent('SUPPORT');
    const bm = await approvedBoardman();
    const competition = await openCompetition(bm);
    const old = await fundedBetter();
    await old.agent.post('/api/bets').send({ betOptionId: competition.betOptions[0].id, stake: 500 });
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    await prisma.user.update({ where: { id: old.userId }, data: { createdAt: tenDaysAgo } });
    await prisma.bet.updateMany({ where: { betterId: old.userId }, data: { placedAt: tenDaysAgo } });

    const { metrics } = (await support.agent.get('/api/admin/pilot-metrics')).body;
    expect(metrics.activity.last7Days).toMatchObject({ newBetters: 0, activeBetters: 0, betsPlaced: 0 });
    expect(metrics.activity.last30Days).toMatchObject({ newBetters: 1, activeBetters: 1, betsPlaced: 1 });
    // The staff accounts the fixtures created are ADMIN, not BETTER/BOARDMAN.
    expect(metrics.betters.signedUp).toBe(1);
  });

  it('is for staff only', async () => {
    const better = await fundedBetter();
    expect((await better.agent.get('/api/admin/pilot-metrics')).status).toBe(403);
    expect((await request(app).get('/api/admin/pilot-metrics')).status).toBe(401);
  });
});
