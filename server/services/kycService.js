const crypto = require('crypto');
const prisma = require('../config/db');
const AppError = require('../utils/appError');
const kycProvider = require('./kycProvider');
const logger = require('../utils/logger');
const env = require('../config/env');

// BVN/NIN values are never stored in plaintext. A keyless SHA-256 of an
// 11-digit number can be reversed by hashing all 10^11 candidates, so the
// digest is keyed (HMAC) with a secret held outside the database
// (FEAT-087): a leaked table alone gives nothing away.
function hashIdentityValue(value) {
  return crypto.createHmac('sha256', env.kyc.hashSecret).update(value).digest('hex');
}

const MIN_AGE_YEARS = 18;

function calculateAge(dateOfBirth) {
  const now = new Date();
  let age = now.getFullYear() - dateOfBirth.getFullYear();
  const hasHadBirthdayThisYear =
    now.getMonth() > dateOfBirth.getMonth() ||
    (now.getMonth() === dateOfBirth.getMonth() && now.getDate() >= dateOfBirth.getDate());
  if (!hasHadBirthdayThisYear) age -= 1;
  return age;
}

// Verifies a BVN or NIN against the (stubbed, see kycProvider.js) provider
// and records the attempt either way. A match upgrades the user to TIER_1
// — UNLESS the provider's own date of birth shows they're under 18
// (TASK-028), in which case the match is recorded but the tier stays at
// TIER_0 and no amount of retrying with the same or a different real ID
// changes that outcome; this is a genuine, not a soft, rejection. There's
// no separate "review" state in this MVP; a real provider integration
// would likely also check the returned name matches the account's
// fullName, which the stub doesn't yet model.
async function verifyBvnOrNin(userId, { idType, value }) {
  if (!['BVN', 'NIN'].includes(idType)) {
    throw new AppError('idType must be BVN or NIN', 422);
  }
  if (!env.kyc.hashSecret) {
    logger.error({ event: 'kyc.not_configured' }, 'KYC_HASH_SECRET is not set; ID checks are off');
    throw new AppError('ID checks are not available right now. Please try again later.', 503, 'KYC_UNAVAILABLE');
  }

  const { matched, dateOfBirth, provider } = await kycProvider.verifyIdentity({ idType, value });
  const underage = matched && dateOfBirth ? calculateAge(dateOfBirth) < MIN_AGE_YEARS : false;

  await prisma.kycVerification.create({
    data: {
      userId,
      idType,
      valueHash: hashIdentityValue(value),
      matched,
      dateOfBirth: dateOfBirth ?? undefined,
      underage,
      provider,
    },
  });

  // An under-18 ID ends play, not just the withdrawal upgrade (FEAT-086).
  // Conditional so a repeat check keeps the first date.
  if (underage) {
    await prisma.user.updateMany({ where: { id: userId, ageRestrictedAt: null }, data: { ageRestrictedAt: new Date() } });
    logger.warn({ event: 'kyc.underage', userId }, 'ID check shows an under-18 user; play blocked');
  }

  const upgrades = matched && !underage;
  if (upgrades) {
    await prisma.user.update({ where: { id: userId }, data: { kycTier: 'TIER_1' } });
  }

  return { matched, underage, kycTier: upgrades ? 'TIER_1' : 'TIER_0' };
}

module.exports = { verifyBvnOrNin };
