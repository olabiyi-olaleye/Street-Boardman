const prisma = require('../config/db');

// Pilot metrics (FEAT-064): how far people get through the product, from
// data the platform already stores. Counts only: no new tracking, no
// personal data in the response (NDPA), and staff accounts are left out.
const DAY_MS = 24 * 60 * 60 * 1000;
const WINDOWS = { last7Days: 7, last30Days: 30 };

async function betterFunnel() {
  const better = { role: 'BETTER' };
  const [signedUp, deposited, placedBet, repeatRows] = await Promise.all([
    prisma.user.count({ where: better }),
    prisma.user.count({ where: { ...better, deposits: { some: { status: 'SUCCESSFUL' } } } }),
    prisma.user.count({ where: { ...better, bets: { some: {} } } }),
    prisma.bet.groupBy({ by: ['betterId'], having: { betterId: { _count: { gte: 2 } } } }),
  ]);
  return { signedUp, deposited, placedBet, placedRepeatBets: repeatRows.length };
}

async function boardmanFunnel() {
  const [applied, approved, createdCompetition, completedCompetition] = await Promise.all([
    prisma.boardmanProfile.count(),
    prisma.boardmanProfile.count({ where: { approvalStatus: 'APPROVED' } }),
    prisma.boardmanProfile.count({ where: { competitions: { some: {} } } }),
    prisma.boardmanProfile.count({ where: { competitions: { some: { status: 'COMPLETED' } } } }),
  ]);
  return { applied, approved, createdCompetition, completedCompetition };
}

async function activitySince(since) {
  const [newBetters, newBoardmen, activeBetters, betsPlaced, competitionsCreated, disputesOpened] = await Promise.all([
    prisma.user.count({ where: { role: 'BETTER', createdAt: { gte: since } } }),
    prisma.user.count({ where: { role: 'BOARDMAN', createdAt: { gte: since } } }),
    prisma.user.count({ where: { role: 'BETTER', bets: { some: { placedAt: { gte: since } } } } }),
    prisma.bet.count({ where: { placedAt: { gte: since } } }),
    prisma.competition.count({ where: { createdAt: { gte: since } } }),
    prisma.dispute.count({ where: { createdAt: { gte: since } } }),
  ]);
  return { newBetters, newBoardmen, activeBetters, betsPlaced, competitionsCreated, disputesOpened };
}

async function summary({ now = new Date() } = {}) {
  const windowEntries = Object.entries(WINDOWS);
  const [betters, boardmen, ...windows] = await Promise.all([
    betterFunnel(),
    boardmanFunnel(),
    ...windowEntries.map(([, days]) => activitySince(new Date(now.getTime() - days * DAY_MS))),
  ]);
  const activity = Object.fromEntries(windowEntries.map(([name], i) => [name, windows[i]]));
  return { generatedAt: now.toISOString(), betters, boardmen, activity };
}

module.exports = { summary };
