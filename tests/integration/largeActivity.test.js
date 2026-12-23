// Large-activity report (FEAT-098): single movements at or above
// ₦100,000, and users whose deposits + withdrawals + stakes in one Lagos
// day reach ₦250,000 (both editable in Settings).
const { resetDatabase, prisma } = require('../helpers/reset');
const { resetAuthLimiter, fundedBetter, approvedBoardman, openCompetition, staffAgent } = require('../helpers/fixtures');

beforeEach(async () => {
  await resetDatabase();
  await resetAuthLimiter();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('GET /api/admin/reports/large-activity', () => {
  it('lists large single movements and large daily totals, and nobody else', async () => {
    const bm = await approvedBoardman();
    const competition = await openCompetition(bm);
    const big = await fundedBetter(150000);
    await big.agent.post('/api/bets').send({ betOptionId: competition.betOptions[0].id, stake: 120000 });
    const steady = await fundedBetter(90000); // under both thresholds
    await steady.agent.post('/api/bets').send({ betOptionId: competition.betOptions[0].id, stake: 1000 });

    const finance = (await staffAgent('FINANCE')).agent;
    const res = await finance.get('/api/admin/reports/large-activity');
    expect(res.status).toBe(200);
    const { report } = res.body;
    expect(report.thresholds).toEqual({ singleTransactionNgn: 100000, dailyTotalNgn: 250000 });
    expect(report.transactions.map((t) => [t.type, t.amount, t.user.id]).sort()).toEqual([
      ['BET_STAKE', '120000.00', big.userId],
      ['DEPOSIT', '150000.00', big.userId],
    ]);
    expect(report.dailyTotals).toHaveLength(1);
    expect(report.dailyTotals[0]).toMatchObject({ user: { id: big.userId }, deposits: '150000.00', staked: '120000.00', total: '270000.00' });
    // Staff-safe user fields only.
    expect(Object.keys(report.transactions[0].user).sort()).toEqual(['fullName', 'id', 'kycTier', 'phone', 'role']);
  });

  it('follows the thresholds set in Settings', async () => {
    const small = await fundedBetter(30000);
    const admin = (await staffAgent('SUPER_ADMIN')).agent;
    await admin.patch('/api/admin/settings').send({ largeTransactionNgn: 25000, largeDailyTotalNgn: 25000 });
    const { report } = (await admin.get('/api/admin/reports/large-activity')).body;
    expect(report.transactions.map((t) => t.user.id)).toEqual([small.userId]);
    expect(report.dailyTotals.map((d) => d.user.id)).toEqual([small.userId]);
  });

  it('downloads as CSV, and the export is audited', async () => {
    const big = await fundedBetter(260000);
    const finance = await staffAgent('FINANCE');
    const res = await finance.agent.get('/api/admin/reports/large-activity?format=csv');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    const lines = res.text.trim().split(/\r?\n/);
    expect(lines[0]).toBe('kind,date,userId,fullName,phone,role,kycTier,type,amount');
    expect(lines.filter((l) => l.startsWith('SINGLE,'))).toHaveLength(1);
    expect(lines.filter((l) => l.startsWith('DAILY_TOTAL,') && l.includes(big.userId))).toHaveLength(1);
    expect(await prisma.auditLog.count({ where: { action: 'DATA_EXPORTED', entityType: 'large-activity', actorUserId: finance.userId } })).toBe(1);
  });

  it('is for staff who can see the ledger', async () => {
    const support = (await staffAgent('SUPPORT')).agent;
    expect((await support.get('/api/admin/reports/large-activity')).status).toBe(403);
    const better = await fundedBetter(100);
    expect((await better.agent.get('/api/admin/reports/large-activity')).status).toBe(403);
  });
});
