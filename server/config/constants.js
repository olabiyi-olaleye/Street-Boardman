module.exports = {
  ROLES: {
    BETTER: 'BETTER',
    BOARDMAN: 'BOARDMAN',
    ADMIN: 'ADMIN',
  },
  SETTING_KEYS: {
    BOARDMAN_COMMISSION_RATE: 'boardmanCommissionRate',
    PLATFORM_COMMISSION_RATE: 'platformCommissionRate',
    RESULT_CONFIRMATION_WINDOW_HOURS: 'resultConfirmationWindowHours',
    MINIMUM_BETTERS: 'minimumBetters',
    // Platform money limits by verification tier, in naira (FEAT-096).
    // Placeholders until the licence and the lawyer set real ones.
    TIER0_DAILY_DEPOSIT_NGN: 'tier0DailyDepositNgn',
    TIER0_MAX_STAKE_NGN: 'tier0MaxStakeNgn',
    TIER1_DAILY_DEPOSIT_NGN: 'tier1DailyDepositNgn',
    TIER1_DAILY_WITHDRAWAL_NGN: 'tier1DailyWithdrawalNgn',
    // Total an unverified user may ever deposit before the BVN/NIN check
    // is required (FEAT-097).
    KYC_REQUIRED_ABOVE_NGN: 'kycRequiredAboveNgn',
    // What the large-activity report lists (FEAT-098).
    LARGE_TRANSACTION_NGN: 'largeTransactionNgn',
    LARGE_DAILY_TOTAL_NGN: 'largeDailyTotalNgn',
  },
  // Business details shown in the footer and on the Contact page
  // (FEAT-103). Text, unlike SETTING_KEYS; empty until staff fill them in,
  // and an empty one is not shown.
  BUSINESS_KEYS: ['businessName', 'businessRcNumber', 'businessLicence', 'businessAddress', 'businessEmail', 'businessPhone'],
  // Current versions of the documents users must accept (FEAT-060).
  // Bumping one makes every user's consent "required" again.
  POLICY_VERSIONS: {
    TERMS: '2026-10-27',
    PRIVACY: '2026-10-27',
    BOARDMAN_AGREEMENT: '2026-12-23',
  },
  // Which of those each role accepts (FEAT-105). Boardmen run competitions
  // and earn commission, so they also sign the Boardman agreement.
  POLICIES_BY_ROLE: {
    BETTER: ['TERMS', 'PRIVACY'],
    BOARDMAN: ['TERMS', 'PRIVACY', 'BOARDMAN_AGREEMENT'],
    ADMIN: ['TERMS', 'PRIVACY'],
  },
  COOKIE_NAMES: {
    ACCESS: 'sb_access',
    REFRESH: 'sb_refresh',
  },
};
