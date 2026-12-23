const prisma = require('../config/db');
const logger = require('../utils/logger');

// Pilot feedback (FEAT-066): what a tester found confusing or broken, and
// the screen they were on. The message itself is never logged.
async function submitFeedback(user, { message, page }) {
  const feedback = await prisma.feedback.create({
    data: { userId: user.id, role: user.role, page, message },
    select: { id: true, createdAt: true },
  });
  logger.info({ event: 'feedback_received', feedbackId: feedback.id, role: user.role, page }, 'Feedback received');
  return feedback;
}

module.exports = { submitFeedback };
