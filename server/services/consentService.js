const crypto = require('crypto');
const prisma = require('../config/db');
const AppError = require('../utils/appError');
const { recordAuditLog } = require('../middleware/auditLog');
const { POLICY_VERSIONS, POLICIES_BY_ROLE } = require('../config/constants');

// The current version of each document this role must accept (FEAT-105).
function policiesFor(role) {
  const docs = POLICIES_BY_ROLE[role] || POLICIES_BY_ROLE.BETTER;
  return Object.fromEntries(docs.map((doc) => [doc, POLICY_VERSIONS[doc]]));
}

// Demonstrable consent to the terms and privacy policy (NDPA, FEAT-060):
// which version each user accepted, and when. Kept apart from
// privacyService so registration (authService) can record it without a
// require cycle.
async function recordConsent(client, userId, role) {
  for (const [document, version] of Object.entries(policiesFor(role))) {
    // ON CONFLICT: accepting the same version twice is a no-op, and a
    // failed insert would abort the caller's transaction.
    await client.$executeRaw`
      INSERT INTO "ConsentRecord" ("id", "userId", "document", "version")
      VALUES (${crypto.randomUUID()}, ${userId}, ${document}, ${version})
      ON CONFLICT ("userId", "document", "version") DO NOTHING`;
  }
}

async function consentStatus(userId, role) {
  const current = policiesFor(role);
  const records = await prisma.consentRecord.findMany({ where: { userId } });
  const accepted = Object.fromEntries(
    Object.keys(current).map((doc) => {
      const versions = records.filter((r) => r.document === doc).sort((a, b) => b.acceptedAt - a.acceptedAt);
      return [doc, versions[0] ? { version: versions[0].version, acceptedAt: versions[0].acceptedAt } : null];
    })
  );
  const required = Object.entries(current).some(([doc, v]) => accepted[doc]?.version !== v);
  return { current, accepted, required };
}

async function acceptCurrentPolicies(userId, role, versions) {
  const current = policiesFor(role);
  const stale = Object.entries(current).filter(([doc, v]) => versions[doc] !== v);
  if (stale.length) {
    throw new AppError('Those are not the current versions of the terms and privacy policy; reload and try again', 409);
  }
  await prisma.$transaction(async (tx) => {
    await recordConsent(tx, userId, role);
    await recordAuditLog(
      { actorUserId: userId, action: 'POLICIES_ACCEPTED', entityType: 'User', entityId: userId, afterState: current },
      tx
    );
  });
  return consentStatus(userId, role);
}

module.exports = { recordConsent, consentStatus, acceptCurrentPolicies, policiesFor };
