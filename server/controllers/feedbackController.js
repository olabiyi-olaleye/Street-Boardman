const asyncHandler = require('../utils/asyncHandler');
const feedbackService = require('../services/feedbackService');

const create = asyncHandler(async (req, res) => {
  const feedback = await feedbackService.submitFeedback(req.user, req.body);
  res.status(201).json({ feedback });
});

module.exports = { create };
