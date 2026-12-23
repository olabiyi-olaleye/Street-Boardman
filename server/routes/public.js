const router = require('express').Router();
const publicController = require('../controllers/publicController');

// No login: the sign-up screens and the footer read this (FEAT-102/103).
router.get('/info', publicController.getInfo);

module.exports = router;
