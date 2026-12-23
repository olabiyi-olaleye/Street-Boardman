const prisma = require('../config/db');
const env = require('../config/env');
const { SETTING_KEYS, BUSINESS_KEYS } = require('../config/constants');
const { recordAuditLog } = require('../middleware/auditLog');

const DEFAULTS = {
  [SETTING_KEYS.BOARDMAN_COMMISSION_RATE]: env.defaults.boardmanCommissionRate,
  [SETTING_KEYS.PLATFORM_COMMISSION_RATE]: env.defaults.platformCommissionRate,
  [SETTING_KEYS.RESULT_CONFIRMATION_WINDOW_HOURS]: env.defaults.resultConfirmationWindowHours,
  [SETTING_KEYS.MINIMUM_BETTERS]: env.defaults.minimumBetters,
  [SETTING_KEYS.TIER0_DAILY_DEPOSIT_NGN]: 50000,
  [SETTING_KEYS.TIER0_MAX_STAKE_NGN]: 20000,
  [SETTING_KEYS.TIER1_DAILY_DEPOSIT_NGN]: 500000,
  [SETTING_KEYS.TIER1_DAILY_WITHDRAWAL_NGN]: 200000,
  [SETTING_KEYS.KYC_REQUIRED_ABOVE_NGN]: 50000,
  [SETTING_KEYS.LARGE_TRANSACTION_NGN]: 100000,
  [SETTING_KEYS.LARGE_DAILY_TOTAL_NGN]: 250000,
};

// Money limits are read on every bet and deposit. One cached read every
// 30 s keeps the hot bet path at its old query count; an admin change made
// through updateSetting clears it at once on this instance (FEAT-096).
const LIMIT_KEYS = [
  SETTING_KEYS.TIER0_DAILY_DEPOSIT_NGN,
  SETTING_KEYS.TIER0_MAX_STAKE_NGN,
  SETTING_KEYS.TIER1_DAILY_DEPOSIT_NGN,
  SETTING_KEYS.TIER1_DAILY_WITHDRAWAL_NGN,
  SETTING_KEYS.KYC_REQUIRED_ABOVE_NGN,
];
const LIMITS_TTL_MS = 30 * 1000;
let limitsCache = null;

async function getLimitSettings() {
  if (limitsCache && limitsCache.expires > Date.now()) return limitsCache.value;
  const rows = await prisma.systemSetting.findMany({ where: { key: { in: LIMIT_KEYS } } });
  const stored = Object.fromEntries(rows.map((r) => [r.key, Number(r.value)]));
  const value = Object.fromEntries(LIMIT_KEYS.map((k) => [k, k in stored ? stored[k] : DEFAULTS[k]]));
  limitsCache = { value, expires: Date.now() + LIMITS_TTL_MS };
  return value;
}

function clearLimitSettingsCache() {
  limitsCache = null;
}

async function getSetting(key) {
  const row = await prisma.systemSetting.findUnique({ where: { key } });
  if (row) return Number(row.value);
  if (key in DEFAULTS) return DEFAULTS[key];
  throw new Error(`Unknown setting key: ${key}`);
}

async function getAllSettings() {
  const keys = Object.values(SETTING_KEYS);
  const values = await Promise.all(keys.map(getSetting));
  return Object.fromEntries(keys.map((key, i) => [key, values[i]]));
}

// Every commission-rate or confirmation-window change is audited (TASK-012)
// — this is money-affecting configuration, not cosmetic settings.
async function updateSetting(key, value, adminUserId) {
  if (!(key in DEFAULTS)) throw new Error(`Unknown setting key: ${key}`);
  const before = await getSetting(key);
  const updated = await prisma.systemSetting.upsert({
    where: { key },
    update: { value: String(value), updatedByAdminId: adminUserId },
    create: { key, value: String(value), updatedByAdminId: adminUserId },
  });
  clearLimitSettingsCache();
  await recordAuditLog({
    actorUserId: adminUserId,
    action: 'SETTING_UPDATED',
    entityType: 'SystemSetting',
    entityId: key,
    beforeState: { value: before },
    afterState: { value: Number(value) },
  });
  return updated;
}

async function getBusinessDetails() {
  const rows = await prisma.systemSetting.findMany({ where: { key: { in: BUSINESS_KEYS } } });
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(BUSINESS_KEYS.map((k) => [k, stored[k] || '']));
}

// Only the filled-in fields, for the public footer and Contact page.
async function getPublicBusinessDetails() {
  const all = await getBusinessDetails();
  return Object.fromEntries(Object.entries(all).filter(([, v]) => v));
}

// Audited like the money settings: these are what users are told about who
// runs the platform, so a change should be traceable (FEAT-103).
async function updateBusinessDetails(details, adminUserId) {
  const before = await getBusinessDetails();
  const changed = Object.entries(details).filter(([k, v]) => BUSINESS_KEYS.includes(k) && before[k] !== v);
  if (!changed.length) return before;
  await prisma.$transaction(async (tx) => {
    for (const [key, value] of changed) {
      await tx.systemSetting.upsert({
        where: { key },
        update: { value, updatedByAdminId: adminUserId },
        create: { key, value, updatedByAdminId: adminUserId },
      });
    }
    await recordAuditLog({
      actorUserId: adminUserId,
      action: 'SETTING_UPDATED',
      entityType: 'SystemSetting',
      entityId: 'business',
      beforeState: Object.fromEntries(changed.map(([k]) => [k, before[k]])),
      afterState: Object.fromEntries(changed),
    }, tx);
  });
  return getBusinessDetails();
}

module.exports = {
  getSetting,
  getAllSettings,
  updateSetting,
  getLimitSettings,
  clearLimitSettingsCache,
  LIMIT_KEYS,
  getBusinessDetails,
  getPublicBusinessDetails,
  updateBusinessDetails,
};
