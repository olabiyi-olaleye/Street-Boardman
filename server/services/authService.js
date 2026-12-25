const prisma = require('../config/db');
const env = require('../config/env');
const consentService = require('./consentService');
const AppError = require('../utils/appError');
const password = require('../utils/password');
const walletService = require('./walletService');
const deviceService = require('./deviceService');
const { ROLES } = require('../config/constants');
const logger = require('../utils/logger');
const staffSecurity = require('./staffSecurityService');
const notificationService = require('./notificationService');
const { recordAuditLog } = require('../middleware/auditLog');

async function registerBetter({ fullName, phone, pin, acceptPolicies }, fingerprint) {
  const existing = await prisma.user.findUnique({ where: { phone } });
  if (existing) throw new AppError('An account with this phone number already exists', 409);

  assertPoliciesAccepted(acceptPolicies);
  const pinHash = await password.hash(pin);
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { role: ROLES.BETTER, fullName, phone, passwordHash: pinHash, deviceFingerprint: fingerprint, ageConfirmedAt: new Date() },
    });
    await walletService.createWalletForUser(tx, user.id, 'BETTER', true);
    await deviceService.flagIfDeviceReused(tx, { newUserId: user.id, fingerprint });
    if (acceptPolicies) await consentService.recordConsent(tx, user.id, ROLES.BETTER);
    return user;
  });
}

// With REQUIRE_POLICY_CONSENT on, sign-up needs the terms and privacy
// policy ticked; otherwise the new account could not bet or deposit
// (requireConsent) until it accepted them (FEAT-102).
function assertPoliciesAccepted(acceptPolicies) {
  if (env.privacy.requireConsent && acceptPolicies !== true) {
    throw new AppError('Please accept the terms and privacy policy to sign up', 422, 'CONSENT_REQUIRED');
  }
}

async function registerBoardman({ fullName, phone, pin, businessLocation, kycDocumentUrl, acceptPolicies }, fingerprint) {
  const existing = await prisma.user.findUnique({ where: { phone } });
  if (existing) throw new AppError('An account with this phone number already exists', 409);

  assertPoliciesAccepted(acceptPolicies);
  const pinHash = await password.hash(pin);
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { role: ROLES.BOARDMAN, fullName, phone, passwordHash: pinHash, deviceFingerprint: fingerprint, ageConfirmedAt: new Date() },
    });
    await tx.boardmanProfile.create({
      data: { userId: user.id, businessLocation, kycDocumentUrl, approvalStatus: 'PENDING_APPROVAL' },
    });
    await walletService.createWalletForUser(tx, user.id, 'BOARDMAN', true);
    await deviceService.flagIfDeviceReused(tx, { newUserId: user.id, fingerprint });
    if (acceptPolicies) await consentService.recordConsent(tx, user.id, ROLES.BOARDMAN);
    return user;
  });
}

// Per-account brute-force protection (ASVS 2.2.1). The per-IP limiter
// alone can't stop an attacker spreading guesses across many IPs, and a
// 4-digit PIN is only 10,000 possibilities. After MAX_FAILED_ATTEMPTS
// wrong PINs or MFA codes the account locks for LOCK_MINUTES, capping
// guessing at 20 an hour per account. Short lock on purpose: a long one
// would let anyone lock a user out of their own money by typing their
// phone number wrong five times.
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

// Compared against when the phone number doesn't exist, so the response
// takes as long as a real wrong-PIN check and timing doesn't reveal
// which numbers are registered. Generated once, with the real cost
// factor — a malformed hash could fail fast and defeat the point.
let dummyHashPromise;
function dummyCompare(pin) {
  dummyHashPromise = dummyHashPromise || password.hash('not-a-real-account');
  return dummyHashPromise.then((hash) => password.compare(pin, hash));
}

function assertNotLocked(user) {
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const minutes = Math.ceil((user.lockedUntil - Date.now()) / 60000);
    throw new AppError(
      `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
      429
    );
  }
}

// Atomic increment, so concurrent wrong guesses can't slip past the limit
// by all reading the same count.
async function recordFailedAttempt(userId) {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { failedLoginCount: { increment: 1 } },
  });
  if (updated.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
    await prisma.user.update({
      where: { id: userId },
      data: { failedLoginCount: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60 * 1000) },
    });
    // One lock is a forgetful user; many across accounts is an attack —
    // alert routing (TASK-043) can match on this event.
    logger.warn({ event: 'account_locked', userId, role: updated.role }, 'Account locked after repeated failed logins');
  }
}

async function clearFailedAttempts(user) {
  if (user.failedLoginCount === 0 && !user.lockedUntil) return;
  await prisma.user.update({ where: { id: user.id }, data: { failedLoginCount: 0, lockedUntil: null } });
}

async function login({ phone, pin }) {
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    await dummyCompare(pin);
    throw new AppError('Invalid phone number or PIN', 401);
  }
  // Checked before the PIN is even compared: guesses made while locked
  // must not tell an attacker whether they were right.
  assertNotLocked(user);
  if (user.status === 'SUSPENDED') throw new AppError('Account suspended, contact support', 403);

  const valid = await password.compare(pin, user.passwordHash);
  if (!valid) {
    await recordFailedAttempt(user.id);
    throw new AppError('Invalid phone number or PIN', 401);
  }

  // The only moment the plaintext is available to check its length.
  const weak = staffSecurity.isWeakStaffPassword(user, pin);
  if (weak !== user.mustChangePassword) {
    await prisma.user.update({ where: { id: user.id }, data: { mustChangePassword: weak } });
    user.mustChangePassword = weak;
  }
  // Same moment for Betters and Boardmen: a PIN set before FEAT-099 may be
  // 4 digits. Flagged so the app can invite an upgrade; never forced.
  const shortPin = user.role !== 'ADMIN' && pin.length < 6;
  if (shortPin !== user.shortPin) {
    await prisma.user.update({ where: { id: user.id }, data: { shortPin } });
    user.shortPin = shortPin;
  }

  // With MFA on, the PIN is only half the login — the counter resets once
  // the code is verified too, so PIN guesses and code guesses share one
  // budget.
  if (!user.mfaEnabledAt) await clearFailedAttempts(user);
  return user;
}

// One device at a time (FEAT-108): a completed login bumps tokenVersion,
// which ends every session issued before it, so the account is signed in
// only on the phone that just logged in. Called after the PIN (and, for
// staff with MFA, the code) has been accepted, never before.
async function startSingleSession(userId) {
  const user = await prisma.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } });
  logger.info({ event: 'auth.single_session', userId }, 'Login ended any other sessions');
  return user;
}

// Re-confirms the PIN before a sensitive action (ASVS 3.7.1) — so a
// hijacked session, or a phone left unlocked, can't move money out on its
// own. Wrong PINs here count toward the same lockout as login, otherwise
// a stolen session would be an unlimited PIN-guessing oracle.
async function verifyPinStepUp(userId, pin) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError('Not authenticated', 401);
  assertNotLocked(user);
  const valid = await password.compare(pin, user.passwordHash);
  if (!valid) {
    await recordFailedAttempt(user.id);
    throw new AppError('Incorrect PIN', 401);
  }
  await clearFailedAttempts(user);
}

// Requires the current password (a stolen session alone can't change it,
// and wrong guesses count toward lockout). Signs out every other device:
// if the reason for changing is a suspected compromise, the attacker's
// session must not survive it (ASVS 2.1.5 / 3.3.3).
async function changePassword(userId, currentPassword, newPassword) {
  await verifyPinStepUp(userId, currentPassword);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  staffSecurity.validateNewPassword(user, newPassword);
  if (await password.compare(newPassword, user.passwordHash)) {
    throw new AppError('Choose a different password from your current one', 422);
  }

  await prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: userId },
      select: { id: true, role: true, tokenVersion: true },
      data: {
        passwordHash: await password.hash(newPassword),
        mustChangePassword: false,
        shortPin: false,
        passwordChangedAt: new Date(),
        tokenVersion: { increment: 1 },
      },
    });
    await recordAuditLog(
      { actorUserId: userId, action: 'PASSWORD_CHANGED', entityType: 'User', entityId: userId },
      tx
    );
    await notificationService.enqueueCredentialChanged(tx, updated);
  });
}

module.exports = {
  registerBetter,
  registerBoardman,
  login,
  verifyPinStepUp,
  startSingleSession,
  changePassword,
  assertNotLocked,
  recordFailedAttempt,
  clearFailedAttempts,
  MAX_FAILED_ATTEMPTS,
};
