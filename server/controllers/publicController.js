const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');
const { POLICY_VERSIONS } = require('../config/constants');
const settingsService = require('../services/settingsService');

// What the signed-out client needs to draw sign-up and the footer.
const getInfo = asyncHandler(async (req, res) => {
  res.json({
    appMode: env.appMode,
    requireConsent: env.privacy.requireConsent,
    policyVersions: POLICY_VERSIONS,
    business: await settingsService.getPublicBusinessDetails(),
  });
});

module.exports = { getInfo };
