/**
 * Admin dashboard routes
 * Stats and overview data for the admin panel
 */

const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const { getDashboardStats } = require('../controllers/adminController');

router.get('/stats', protect, adminOnly, getDashboardStats);

module.exports = router;
