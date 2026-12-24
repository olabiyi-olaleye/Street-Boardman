const prisma = require('../config/db');
const AppError = require('../utils/appError');
const password = require('../utils/password');
const otpService = require('./otpService');
const notificationService = require('./notificationService');
const logger = require('../utils/logger');
const { recordAuditLog } = require('../middleware/auditLog');

// Forgot PIN (FEAT-100, ASVS O7): a one-time code to the account's phone,
// then a new 6-digit PIN. Betters and Boardmen only; staff passwords are
// reset by another super admin.
//
// Neither step may reveal whether a phone number has an account: the
// request always answers the same way, and every failed confirm gives the
// same message.
//
// In DEMO without an SMS provider the code is written to the server log
// (smsProvider), never to the response: on a shared demo, showing it would
// let anyone who knows a tester's number take over the account. Staff read
// it from the log and give it to the tester once they know who is asking.

const GENERIC_CONFIRM_ERROR = 'That code is wrong or has expired. Request a new one.';

async function resettableUser(phone) {
  const user = await prisma.user.findUnique({ where: { phone }, select: { id: true, role: true, deletedAt: true } });
  return user && user.role !== 'ADMIN' && !user.deletedAt ? user : null;
}

async function requestReset(phone) {
  const user = await resettableUser(phone);
  if (!user) {
    // Similar work to the real path, so timing says little either way.
    await password.hash('no-account-dummy');
    return;
  }
  try {
    await otpService.requestOtp(phone, 'PIN_RESET');
  } catch (err) {
    // A second request inside the cooldown gets no new code, but answering
    // 429 here (and never for unknown numbers) would reveal the account.
    if (err.statusCode !== 429) throw err;
  }
}

async function confirmReset(phone, code, newPin) {
  const user = await resettableUser(phone);
  if (!user) throw new AppError(GENERIC_CONFIRM_ERROR, 400);
  try {
    await otpService.verifyOtp(phone, 'PIN_RESET', code);
  } catch (err) {
    if (err.statusCode && err.statusCode < 500) throw new AppError(GENERIC_CONFIRM_ERROR, 400);
    throw err;
  }

  const passwordHash = await password.hash(newPin);
  await prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: user.id },
      select: { id: true, role: true, tokenVersion: true },
      data: {
        passwordHash,
        shortPin: false,
        passwordChangedAt: new Date(),
        failedLoginCount: 0,
        lockedUntil: null,
        // Whoever had the old PIN may have a session open; end them all.
        tokenVersion: { increment: 1 },
      },
    });
    await recordAuditLog({ actorUserId: user.id, action: 'PIN_RESET', entityType: 'User', entityId: user.id }, tx);
    await notificationService.enqueueCredentialChanged(tx, updated);
  });
  logger.info({ event: 'auth.pin_reset', userId: user.id }, 'PIN reset by SMS code');
}

module.exports = { requestReset, confirmReset, GENERIC_CONFIRM_ERROR };
