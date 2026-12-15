/**
 * Contact Us routes
 * Public: submit a message
 * Admin: view and mark as read
 */

const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const {
  submitMessage,
  getMessages,
  markAsRead,
} = require('../controllers/contactController');

router.post('/', submitMessage);
router.get('/', protect, adminOnly, getMessages);
router.patch('/:id/read', protect, adminOnly, markAsRead);

module.exports = router;
