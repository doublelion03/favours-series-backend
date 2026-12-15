/**
 * Order Controller
 */

const prisma = require('../utils/prisma');

/**
 * Helper: generate a simple unique order number
 */
const generateOrderNumber = () => {
  const date = new Date();
  const prefix = `FS${date.getFullYear()}${(date.getMonth() + 1).toString().padStart(2, '0')}`;
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${random}`;
};

/**
 * POST /api/orders
 * Customer creates an order (must be logged in).
 * Body: { items: [{ productId, variantId?, quantity }], shippingAddress }
 */
const createOrder = async (req, res, next) => {
  try {
    const { items, shippingAddress } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Order must contain at least one item.' });
    }

    if (!shippingAddress || !shippingAddress.fullName || !shippingAddress.phone || !shippingAddress.address) {
      return res.status(400).json({ message: 'Complete shipping address is required.' });
    }

    // Fetch products and calculate total
    let totalAmount = 0;
    const orderItemsData = [];

    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        include: { variants: true },
      });

      if (!product || !product.isActive) {
        return res.status(400).json({ message: `Product not found or unavailable.` });
      }

      let size = null;
      let color = null;
      let variantId = item.variantId || null;

      if (variantId) {
        const variant = product.variants.find((v) => v.id === variantId);
        if (!variant) {
          return res.status(400).json({ message: 'Invalid product variant.' });
        }
        if (variant.stock < item.quantity) {
          return res.status(400).json({ message: `Not enough stock for ${product.name}.` });
        }
        size = variant.size;
        color = variant.color;
      }

      const lineTotal = Number(product.price) * item.quantity;
      totalAmount += lineTotal;

      orderItemsData.push({
        productId: product.id,
        variantId,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
        size,
        color,
      });
    }

    // Create order + items in a transaction
    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId: req.user.id,
          totalAmount,
          shippingAddress,
          status: 'PENDING',
          paymentStatus: 'PENDING',
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: true,
        },
      });

      // Reduce stock for variants
      for (const item of items) {
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }

      return newOrder;
    });

    res.status(201).json({
      message: 'Order placed successfully. Payment can be completed next.',
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/orders/my-orders
 */
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/orders/:id
 * Customer can only view their own order. Admin can view any.
 */
const getOrderById = async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        items: true,
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    // Only owner or admin
    if (order.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Not authorized to view this order.' });
    }

    res.json(order);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/orders  (Admin)
 */
const getAllOrders = async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        items: true,
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders);
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/orders/:id/status  (Admin)
 * Body: { status, trackingNumber?, paymentStatus? }
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, trackingNumber, paymentStatus } = req.body;

    const data = {};
    if (status) data.status = status;
    if (trackingNumber !== undefined) data.trackingNumber = trackingNumber;
    if (paymentStatus) data.paymentStatus = paymentStatus;

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data,
      include: { items: true },
    });

    res.json(order);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
};
