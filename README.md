# Favour's Series – Backend

Node.js + Express + Prisma + PostgreSQL API for the Favour's Series store.

## Features

- Customer registration & login (JWT)
- Seeded Admin account (created only via seed script)
- Hierarchical categories (Clothes → Jeans, Joggers, etc.)
- Products with variants (size / color / stock)
- Orders (account required)
- Contact Us messages
- Admin dashboard stats
- Local image storage ready

## Quick Start (Local)

1. Copy environment file:
   ```bash
   cp .env.example .env
   ```
2. Edit `.env` with your PostgreSQL connection string and a strong `JWT_SECRET`.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Set up the database and seed the admin + categories:
   ```bash
   npx prisma migrate dev --name init
   npm run prisma:seed
   ```
5. Start the server:
   ```bash
   npm run dev
   ```

The API will run on `http://localhost:5000`.

## Default Admin

Created by the seed script (change the password immediately after first login):

- Email: value of `ADMIN_EMAIL` in `.env`
- Password: value of `ADMIN_PASSWORD` in `.env`

## Project Structure

```
src/
  config/         → app configuration
  controllers/    → route handlers
  middleware/     → auth & error handling
  routes/         → Express routes
  utils/          → shared helpers (Prisma client)
prisma/
  schema.prisma   → database models
  seed.js         → creates first admin + categories
uploads/          → product images (local storage)
```

## Important Notes

- Never commit the real `.env` file.
- Admin accounts cannot be created through the public registration endpoint.
- Payment gateway integration is intentionally left as a clear placeholder for later.
