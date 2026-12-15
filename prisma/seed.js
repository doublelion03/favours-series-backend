/**
 * Seed script
 * ------------
 * This runs once when you set up the database.
 * It creates the first ADMIN user and a few starter categories.
 *
 * Usage: npm run prisma:seed
 * or:    npm run db:setup
 */

require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const slugify = require('slugify');

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seed...');

  // 1. Create the first Admin account
  const adminEmail = process.env.ADMIN_EMAIL || 'admin';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 12);

    await prisma.user.create({
      data: {
        email: adminEmail,
        password: hashedPassword,
        firstName: 'Store',
        lastName: 'Admin',
        role: 'ADMIN',
      },
    });

    console.log(`Admin created: ${adminEmail}`);
    console.log('IMPORTANT: Change the admin password after first login.');
  } else {
    console.log('Admin already exists, skipping...');
  }

  // 2. Create top-level categories
  const topCategories = [
    { name: 'Clothes', description: 'Apparel and clothing items' },
    { name: 'Shoes', description: 'Footwear for all occasions' },
    { name: 'Bags', description: 'Handbags, backpacks and more' },
    { name: 'Accessories', description: 'Belts, jewelry, scarves and extras' },
  ];

  for (const cat of topCategories) {
    const slug = slugify(cat.name, { lower: true, strict: true });

    const existing = await prisma.category.findUnique({ where: { slug } });

    if (!existing) {
      await prisma.category.create({
        data: {
          name: cat.name,
          slug,
          description: cat.description,
        },
      });
      console.log(`Category created: ${cat.name}`);
    }
  }

  // 3. Example sub-categories under Clothes
  const clothes = await prisma.category.findUnique({ where: { slug: 'clothes' } });

  if (clothes) {
    const subCategories = [
      { name: 'Jeans', parentId: clothes.id },
      { name: 'Joggers', parentId: clothes.id },
      { name: 'T-Shirts', parentId: clothes.id },
      { name: 'Dresses', parentId: clothes.id },
    ];

    for (const sub of subCategories) {
      const slug = slugify(sub.name, { lower: true, strict: true });
      const existing = await prisma.category.findUnique({ where: { slug } });

      if (!existing) {
        await prisma.category.create({
          data: {
            name: sub.name,
            slug,
            parentId: sub.parentId,
          },
        });
        console.log(`Sub-category created: ${sub.name}`);
      }
    }
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
