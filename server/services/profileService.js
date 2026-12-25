const prisma = require('../config/db');
const AppError = require('../utils/appError');
const { recordAuditLog } = require('../middleware/auditLog');

// Profile edits from the app (FEAT-109). Every change is audited with its
// before and after: the insider-betting check (TASK-014) compares names, so
// a Boardman renaming themselves to dodge it has to leave a trail an admin
// can see, and a location change moves where their competitions are listed.
async function updateProfile(user, { fullName, email, businessLocation }) {
  const nameChanges = fullName !== undefined && fullName !== user.fullName;
  // Once an ID check has matched, the name is the one on the ID. Letting it
  // drift afterwards would make the verification meaningless.
  if (nameChanges && user.kycTier !== 'TIER_0') {
    throw new AppError('Your name matches your verified ID and can’t be changed here. Contact support if it is wrong.', 409, 'NAME_LOCKED');
  }
  if (businessLocation !== undefined && user.role !== 'BOARDMAN') {
    throw new AppError('Only Boardmen have a business location', 422);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: user.id },
      data: { fullName: fullName ?? undefined, email: email ?? undefined },
    });
    if (nameChanges) {
      await recordAuditLog(
        {
          actorUserId: user.id,
          action: 'PROFILE_NAME_CHANGED',
          entityType: 'User',
          entityId: user.id,
          beforeState: { fullName: user.fullName },
          afterState: { fullName },
        },
        tx
      );
    }

    let boardmanProfile = null;
    if (user.role === 'BOARDMAN') {
      const before = await tx.boardmanProfile.findUnique({ where: { userId: user.id } });
      boardmanProfile = before;
      if (businessLocation !== undefined && businessLocation !== before.businessLocation) {
        boardmanProfile = await tx.boardmanProfile.update({ where: { userId: user.id }, data: { businessLocation } });
        await recordAuditLog(
          {
            actorUserId: user.id,
            action: 'PROFILE_LOCATION_CHANGED',
            entityType: 'BoardmanProfile',
            entityId: before.id,
            beforeState: { businessLocation: before.businessLocation },
            afterState: { businessLocation },
          },
          tx
        );
      }
    }
    return { user: updated, boardmanProfile };
  });
}

module.exports = { updateProfile };
