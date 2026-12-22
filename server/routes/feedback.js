const router = require('express').Router();
const requireAuth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { feedbackLimiter } = require('../middleware/rateLimit');
const feedbackController = require('../controllers/feedbackController');
const { feedbackSchema } = require('../validators/schemas');

// Any signed-in user, any role (FEAT-066).
router.post('/', requireAuth, feedbackLimiter, validate(feedbackSchema), feedbackController.create);

module.exports = router;
