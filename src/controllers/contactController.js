/**
 * Contact Us Controller
 */

const prisma = require('../utils/prisma');

/**
 * POST /api/contact
 * Anyone can submit a message (logged in or not).
 */
const submitMessage = async (req, res, next) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: 'Name, email, subject and message are required.' });
    }

    const contactMessage = await prisma.contactMessage.create({
      data: {
        name,
        email,
        phone: phone || null,
        subject,
        message,
        userId: req.user ? req.user.id : null, // optional, if protect is used later
      },
    });

    res.status(201).json({
      message: 'Your message has been received. We will get back to you soon.',
      id: contactMessage.id,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/contact  (Admin)
 */
const getMessages = async (req, res, next) => {
  try {
    const messages = await prisma.contactMessage.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(messages);
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/contact/:id/read  (Admin)
 */
const markAsRead = async (req, res, next) => {
  try {
    const message = await prisma.contactMessage.update({
      where: { id: req.params.id },
      data: { isRead: true },
    });
    res.json(message);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitMessage,
  getMessages,
  markAsRead,
};
