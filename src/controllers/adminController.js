/**
 * Admin Dashboard Controller
 */

const prisma = require('../utils/prisma');

/**
 * GET /api/admin/stats
 * Returns basic numbers for the admin dashboard.
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalOrders,
      pendingOrders,
      totalProducts,
      lowStockVariants,
      unreadMessages,
      recentOrders,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: 'PENDING' } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.productVariant.count({ where: { stock: { lte: 5 } } }),
      prisma.contactMessage.count({ where: { isRead: false } }),
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { firstName: true, lastName: true, email: true } },
          items: true,
        },
      }),
    ]);

    res.json({
      totalOrders,
      pendingOrders,
      totalProducts,
      lowStockCount: lowStockVariants,
      unreadMessages,
      recentOrders,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats };
