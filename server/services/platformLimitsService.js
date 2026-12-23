const AppError = require('../utils/appError');
const settingsService = require('./settingsService');
const { SETTING_KEYS } = require('../config/constants');
const { toDecimal } = require('../utils/money');

// Platform money limits by verification tier (FEAT-096). Separate from the
// limits users set themselves (responsibleGamblingService): these are the
// operator's, apply to everyone on a tier, and staff change them in admin
// Settings. The amounts are placeholders until the licence conditions and
// the lawyer set real ones.
//
// A day is the last 24 hours, the same window the user-set limits use.

const DAY_MS = 24 * 3600 * 1000;
const naira = (n) => `₦${Number(n).toLocaleString('en-NG')}`;

function refuse(message) {
  throw new AppError(message, 403, 'PLATFORM_LIMIT');
}

// Locking the user's wallet row first serialises that user's concurrent
// deposits or withdrawals, so two can't each fit under the limit and
// exceed it together. Other users never wait on it.
async function lockWallet(tx, userId) {
  await tx.$queryRaw`SELECT id FROM "Wallet" WHERE "userId" = ${userId} FOR UPDATE`;
}

// Checked before the bet transaction: a single stake needs no running
// total, so no lock and, with the cached settings, no extra query.
async function enforceStake({ kycTier }, stake) {
  if (kycTier === 'TIER_1') return;
  const limits = await settingsService.getLimitSettings();
  const max = limits[SETTING_KEYS.TIER0_MAX_STAKE_NGN];
  if (toDecimal(stake).gt(max)) {
    refuse(`Until you verify your ID, the most you can stake on one bet is ${naira(max)}`);
  }
}

// Inside the deposit transaction. Counts PENDING deposits too: an opened
// Paystack payment can still complete.
async function enforceDeposit(tx, { userId, kycTier }, amount) {
  const limits = await settingsService.getLimitSettings();
  const daily = limits[kycTier === 'TIER_1' ? SETTING_KEYS.TIER1_DAILY_DEPOSIT_NGN : SETTING_KEYS.TIER0_DAILY_DEPOSIT_NGN];
  await lockWallet(tx, userId);
  const { _sum } = await tx.deposit.aggregate({
    where: { userId, createdAt: { gte: new Date(Date.now() - DAY_MS) }, status: { in: ['SUCCESSFUL', 'PENDING'] } },
    _sum: { amount: true },
  });
  const used = toDecimal(_sum.amount || 0);
  if (used.plus(amount).gt(daily)) {
    const left = toDecimal(daily).minus(used);
    refuse(`This would go over the ${naira(daily)} daily deposit limit for your account (${naira(left.gt(0) ? left : 0)} left today)`);
  }
  if (kycTier !== 'TIER_1') await requireKycAboveTotal(tx, userId, amount, limits[SETTING_KEYS.KYC_REQUIRED_ABOVE_NGN]);
}

// Customer due diligence before larger sums come in, not only when money
// leaves (FEAT-097, MLPPA 2022). Counts every deposit ever made, since
// verification is a one-off. Runs under enforceDeposit's wallet lock.
async function requireKycAboveTotal(tx, userId, amount, threshold) {
  const { _sum } = await tx.deposit.aggregate({
    where: { userId, status: { in: ['SUCCESSFUL', 'PENDING'] } },
    _sum: { amount: true },
  });
  if (toDecimal(_sum.amount || 0).plus(amount).gt(threshold)) {
    throw new AppError(
      `Verify your ID (BVN or NIN) to deposit more than ${naira(threshold)} in total. It takes a minute, from your profile.`,
      403,
      'KYC_REQUIRED'
    );
  }
}

// Inside the withdrawal transaction. Only verified (TIER_1) users can
// withdraw at all. Rejected and failed withdrawals were returned, so they
// don't count.
async function enforceWithdrawal(tx, userId, amount) {
  const limits = await settingsService.getLimitSettings();
  const daily = limits[SETTING_KEYS.TIER1_DAILY_WITHDRAWAL_NGN];
  await lockWallet(tx, userId);
  const { _sum } = await tx.withdrawal.aggregate({
    where: { userId, requestedAt: { gte: new Date(Date.now() - DAY_MS) }, status: { notIn: ['REJECTED', 'FAILED'] } },
    _sum: { amount: true },
  });
  const used = toDecimal(_sum.amount || 0);
  if (used.plus(amount).gt(daily)) {
    const left = toDecimal(daily).minus(used);
    refuse(`This would go over the ${naira(daily)} daily withdrawal limit (${naira(left.gt(0) ? left : 0)} left today)`);
  }
}

module.exports = { enforceStake, enforceDeposit, enforceWithdrawal };
