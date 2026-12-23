const prisma = require('../config/db');
const AppError = require('../utils/appError');
const settingsService = require('./settingsService');
const { SETTING_KEYS } = require('../config/constants');

// Large or unusual money movement, for staff review and any report the
// AML rules require (FEAT-098, MLPPA 2022). Two views over the same wallet
// transactions the ledger reconciles against:
//   - single deposits, withdrawals and stakes at or above one threshold;
//   - users whose deposits + withdrawals + stakes in one Lagos day reach
//     another.
// This finds activity to look at; it doesn't decide anything is
// suspicious, and it reports nothing to anyone on its own.

const TZ = 'Africa/Lagos';
const DAY_MS = 24 * 3600 * 1000;
const MAX_RANGE_DAYS = 366;
const MAX_ROWS = 1000;

function resolveRange({ from, to }) {
  const end = to ? new Date(to) : new Date();
  const start = from ? new Date(from) : new Date(end.getTime() - 30 * DAY_MS);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) throw new AppError('Invalid date range', 422);
  if (start >= end) throw new AppError('`from` must be before `to`', 422);
  if (end - start > MAX_RANGE_DAYS * DAY_MS) throw new AppError(`At most ${MAX_RANGE_DAYS} days at a time`, 422);
  return { start, end };
}

const money = (value) => Number(value || 0).toFixed(2);

async function report({ from, to } = {}) {
  const { start, end } = resolveRange({ from, to });
  const [single, dailyTotal] = await Promise.all([
    settingsService.getSetting(SETTING_KEYS.LARGE_TRANSACTION_NGN),
    settingsService.getSetting(SETTING_KEYS.LARGE_DAILY_TOTAL_NGN),
  ]);

  // Stakes and withdrawals are negative on the wallet; ABS makes all three
  // comparable. Only users' own wallets: platform and escrow wallets move
  // large sums by design.
  const transactions = await prisma.$queryRaw`
    SELECT t.id, t.type::text AS type, ABS(t.amount) AS amount, t."createdAt",
      u.id AS "userId", u."fullName", u.phone, u.role::text AS role, u."kycTier"::text AS "kycTier"
    FROM "WalletTransaction" t
    JOIN "Wallet" w ON w.id = t."walletId"
    JOIN "User" u ON u.id = w."userId"
    WHERE t.type IN ('DEPOSIT', 'WITHDRAWAL', 'BET_STAKE')
      AND ABS(t.amount) >= ${single}
      AND t."createdAt" >= ${start} AND t."createdAt" < ${end}
    ORDER BY t."createdAt" DESC
    LIMIT ${MAX_ROWS}`;

  const days = await prisma.$queryRaw`
    SELECT to_char(date_trunc('day', (t."createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TZ}), 'YYYY-MM-DD') AS day,
      u.id AS "userId", u."fullName", u.phone, u.role::text AS role, u."kycTier"::text AS "kycTier",
      SUM(CASE WHEN t.type = 'DEPOSIT' THEN t.amount ELSE 0 END) AS deposits,
      SUM(CASE WHEN t.type = 'WITHDRAWAL' THEN -t.amount ELSE 0 END) AS withdrawals,
      SUM(CASE WHEN t.type = 'BET_STAKE' THEN -t.amount ELSE 0 END) AS staked,
      SUM(ABS(t.amount)) AS total
    FROM "WalletTransaction" t
    JOIN "Wallet" w ON w.id = t."walletId"
    JOIN "User" u ON u.id = w."userId"
    WHERE t.type IN ('DEPOSIT', 'WITHDRAWAL', 'BET_STAKE')
      AND t."createdAt" >= ${start} AND t."createdAt" < ${end}
    GROUP BY 1, u.id
    HAVING SUM(ABS(t.amount)) >= ${dailyTotal}
    ORDER BY 1 DESC, total DESC
    LIMIT ${MAX_ROWS}`;

  const user = (r) => ({ id: r.userId, fullName: r.fullName, phone: r.phone, role: r.role, kycTier: r.kycTier });
  return {
    range: { from: start.toISOString(), to: end.toISOString(), timezone: TZ },
    thresholds: { singleTransactionNgn: single, dailyTotalNgn: dailyTotal },
    transactions: transactions.map((r) => ({ id: r.id, type: r.type, amount: money(r.amount), createdAt: r.createdAt, user: user(r) })),
    dailyTotals: days.map((r) => ({
      day: r.day,
      user: user(r),
      deposits: money(r.deposits),
      withdrawals: money(r.withdrawals),
      staked: money(r.staked),
      total: money(r.total),
    })),
  };
}

// One CSV for both views; `kind` says which a row comes from.
const CSV_COLUMNS = [
  ['kind', (r) => r.kind],
  ['date', (r) => r.date],
  ['userId', (r) => r.user.id],
  ['fullName', (r) => r.user.fullName],
  ['phone', (r) => r.user.phone],
  ['role', (r) => r.user.role],
  ['kycTier', (r) => r.user.kycTier],
  ['type', (r) => r.type],
  ['amount', (r) => r.amount],
];

function csvRows(data) {
  return [
    ...data.transactions.map((t) => ({ kind: 'SINGLE', date: t.createdAt, user: t.user, type: t.type, amount: t.amount })),
    ...data.dailyTotals.map((d) => ({ kind: 'DAILY_TOTAL', date: d.day, user: d.user, type: 'ALL', amount: d.total })),
  ];
}

module.exports = { report, csvRows, CSV_COLUMNS };
