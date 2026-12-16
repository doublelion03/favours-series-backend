/**
 * Product Controller
 * Handles listing, viewing, creating, updating products and image upload.
 */

const prisma = require('../utils/prisma');
const slugify = require('slugify');
const supabase = require('../utils/supabase');



const deleteStorageImages = async (imageUrls) => {
  const bucket = process.env.SUPABASE_BUCKET;

  if (!bucket) {
    throw new Error('SUPABASE_BUCKET is not configured.');
  }

  const paths = imageUrls.map((imageUrl) => {
    const url = new URL(imageUrl);
    const prefix = `/storage/v1/object/public/${bucket}/`;

    if (!url.pathname.startsWith(prefix)) {
      throw new Error(`Unsupported Supabase image URL: ${imageUrl}`);
    }

    return decodeURIComponent(url.pathname.slice(prefix.length));
  });

  const uniquePaths = [...new Set(paths)];

  if (uniquePaths.length === 0) return;

  const { data, error } = await supabase.storage
    .from(bucket)
    .remove(uniquePaths);

  if (error) {
    throw new Error(`Supabase Storage deletion failed: ${error.message}`);
  }

  return data;
};



/**
 * GET /api/products
 * Supports category, search, featured filter and pagination.
 */
const getProducts = async (req, res, next) => {
  try {
    const { category, search, featured, page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = { isActive: true };

    if (category) {
      where.category = { slug: category };
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (featured === 'true') {
      where.isFeatured = true;
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { isPrimary: 'desc' } },
          variants: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: Number(limit),
      }),
      prisma.product.count({ where }),
    ]);

    res.json({
      products,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/products/:slug
 */
const getProductBySlug = async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { slug: req.params.slug },
      include: {
        category: true,
        images: { orderBy: { isPrimary: 'desc' } },
        variants: true,
      },
    });

    if (!product || !product.isActive) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    res.json(product);
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/products  (Admin)
 */
const createProduct = async (req, res, next) => {
  try {
    const { name, description, price, compareAtPrice, categoryId, variants, isFeatured } = req.body;

    if (!name || !description || !price || !categoryId) {
      return res.status(400).json({ message: 'Name, description, price and category are required.' });
    }

    const slug = slugify(name, { lower: true, strict: true });

    const existing = await prisma.product.findUnique({ where: { slug } });
    if (existing) {
      return res.status(400).json({ message: 'A product with this name already exists.' });
    }

    const product = await prisma.product.create({
      data: {
        name,
        slug,
        description,
        price,
        compareAtPrice: compareAtPrice || null,
        categoryId,
        isFeatured: isFeatured === true || isFeatured === 'true',
        variants: variants && Array.isArray(variants) && variants.length > 0
          ? {
              create: variants.map((v) => ({
                size: v.size || null,
                color: v.color || null,
                stock: Number(v.stock) || 0,
                sku: v.sku || null,
              })),
            }
          : undefined,
      },
      include: {
        category: true,
        variants: true,
        images: true,
      },
    });

    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/products/:id  (Admin)
 */
const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, price, compareAtPrice, categoryId, isActive, isFeatured } = req.body;

    const data = {};
    if (name) {
      data.name = name;
      data.slug = slugify(name, { lower: true, strict: true });
    }
    if (description !== undefined) data.description = description;
    if (price !== undefined) data.price = price;
    if (compareAtPrice !== undefined) data.compareAtPrice = compareAtPrice;
    if (categoryId) data.categoryId = categoryId;
    if (isActive !== undefined) data.isActive = isActive;
    if (isFeatured !== undefined) data.isFeatured = isFeatured === true || isFeatured === 'true';

    const product = await prisma.product.update({
      where: { id },
      data,
      include: {
        category: true,
        variants: true,
        images: true,
      },
    });

    res.json(product);
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/products/:id  (Admin)
 */

const deleteProduct = async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { images: true },
    });

    if (!product) {
      return res.status(404).json({
        message: 'Product not found.',
      });
    }

    // Remove the product's actual image files from Supabase first.
    await deleteStorageImages(
      product.images.map((image) => image.url)
    );

    // Then delete the product from PostgreSQL.
    // Related ProductImage and ProductVariant records cascade.
    await prisma.product.delete({
      where: { id: req.params.id },
    });

    return res.json({
      message: 'Product and its images deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};



const deleteProductImage = async (req, res, next) => {
  try {
    const image = await prisma.productImage.findFirst({
      where: {
        id: req.params.imageId,
        productId: req.params.id,
      },
    });

    if (!image) {
      return res.status(404).json({
        message: 'Product image not found.',
      });
    }

    // Delete the actual file from Supabase.
    await deleteStorageImages([image.url]);

    // Then remove its database record.
    await prisma.productImage.delete({
      where: { id: image.id },
    });

    return res.json({
      message: 'Product image deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};


/**
 * POST /api/products/:id/images  (Admin)
 * Field name must be "image"
 */

const uploadProductImage = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!req.file) {
      return res.status(400).json({
        message: 'No image file provided.',
      });
    }

    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      return res.status(404).json({
        message: 'Product not found.',
      });
    }

    const existingCount = await prisma.productImage.count({
      where: { productId: id },
    });

    const ext = require('path')
      .extname(req.file.originalname)
      .toLowerCase();

    const filename = `${Date.now()}-${require('crypto')
      .randomBytes(8)
      .toString('hex')}${ext}`;

    const filePath = `products/${id}/${filename}`;

    const { error: uploadError } = await supabase.storage
      .from(process.env.SUPABASE_BUCKET || 'product-images')
      .upload(filePath, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data: publicUrlData } = supabase.storage
      .from(process.env.SUPABASE_BUCKET || 'product-images')
      .getPublicUrl(filePath);

    const image = await prisma.productImage.create({
      data: {
        url: publicUrlData.publicUrl,
        altText: product.name,
        isPrimary: existingCount === 0,
        productId: id,
      },
    });

    res.status(201).json(image);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  deleteProductImage,
  uploadProductImage,
};
