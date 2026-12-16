/**
 * Product routes
 * Public: list & view products
 * Admin: create / update / delete + image upload
 */

const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
  deleteProductImage
} = require('../controllers/productController');

// Public
router.get('/', getProducts);
router.get('/:slug', getProductBySlug);

// Admin only
router.post('/', protect, adminOnly, createProduct);
router.put('/:id', protect, adminOnly, updateProduct);
router.delete('/:id', protect, adminOnly, deleteProduct);
router.delete(
  '/:id/images/:imageId',
  protect,
  adminOnly,
  deleteProductImage
);

// Image upload
router.post('/:id/images', protect, adminOnly, upload.single('image'), uploadProductImage);

module.exports = router;
