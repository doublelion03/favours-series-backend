/**
 * Category Controller
 */

const prisma = require('../utils/prisma');
const slugify = require('slugify');

/**
 * GET /api/categories
 * Returns all categories with their children (nested).
 */
const getCategories = async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { parentId: null }, // top-level only
      include: {
        children: {
          orderBy: { name: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });

    res.json(categories);
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/categories  (Admin)
 */
const createCategory = async (req, res, next) => {
  try {
    const { name, description, parentId } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Category name is required.' });
    }

    const slug = slugify(name, { lower: true, strict: true });

    const existing = await prisma.category.findUnique({ where: { slug } });
    if (existing) {
      return res.status(400).json({ message: 'A category with this name already exists.' });
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description,
        parentId: parentId || null,
      },
    });

    res.status(201).json(category);
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/categories/:id  (Admin)
 */
const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, parentId } = req.body;

    const data = {};
    if (name) {
      data.name = name;
      data.slug = slugify(name, { lower: true, strict: true });
    }
    if (description !== undefined) data.description = description;
    if (parentId !== undefined) data.parentId = parentId || null;

    const category = await prisma.category.update({
      where: { id },
      data,
    });

    res.json(category);
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/categories/:id  (Admin)
 */
const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Prevent deleting a category that still has products
    const productCount = await prisma.product.count({ where: { categoryId: id } });
    if (productCount > 0) {
      return res.status(400).json({
        message: 'Cannot delete category that still has products. Move or delete the products first.',
      });
    }

    await prisma.category.delete({ where: { id } });
    res.json({ message: 'Category deleted.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
