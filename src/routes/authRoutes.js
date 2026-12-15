/**
 * Authentication routes
 * POST /api/auth/register  → create customer account
 * POST /api/auth/login     → login (customer or admin)
 * GET  /api/auth/me        → get current logged-in user
 */

const express = require('express');
const router = express.Router();
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);

module.exports = router;
