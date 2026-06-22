# Atlas Commerce

A production-ready full-stack e-commerce platform with Vue 3, Vite, TypeScript, Pinia, NestJS, Prisma, PostgreSQL, JWT auth, admin dashboard, local cart persistence, and WhatsApp cash-on-delivery checkout.

## Structure

```text
/frontend  Vue 3 storefront and admin UI
/backend   NestJS REST API, Prisma schema, Vercel serverless entrypoint
```

## Backend Local Setup

```bash
cd backend
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```

Backend environment variables:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB?sslmode=require"
JWT_SECRET="replace-with-a-long-random-secret"
FRONTEND_URL="http://localhost:5173"
```

The API runs at `http://localhost:3000/api`.

## Frontend Local Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend environment variables:

```env
VITE_API_URL="http://localhost:3000/api"
VITE_STORE_WHATSAPP_NUMBER="212600000000"
```

The frontend runs at `http://localhost:5173`.

## Admin Credentials

```text
Email: admin@example.com
Password: Admin123456
```

## Production Deployment

### PostgreSQL

Create a PostgreSQL database on Neon, Supabase, or Railway. Copy the production connection string into `DATABASE_URL`.

### Backend on Vercel

1. Import `/backend` as a Vercel project.
2. Add `DATABASE_URL`, `JWT_SECRET`, and `FRONTEND_URL` in Vercel environment variables.
3. Deploy.
4. Run migrations and seed data against production from your machine:

```bash
cd backend
DATABASE_URL="your-production-url" npx prisma migrate deploy
DATABASE_URL="your-production-url" npx prisma db seed
```

The backend includes `backend/vercel.json` and `backend/api/index.ts` for NestJS serverless execution.

### Frontend on Vercel

1. Import `/frontend` as a Vercel project.
2. Add `VITE_API_URL` with the deployed backend URL ending in `/api`.
3. Add `VITE_STORE_WHATSAPP_NUMBER` without `+`, spaces, or dashes.
4. Deploy.

The frontend includes `frontend/vercel.json` so Vue Router works on refresh.

## API Summary

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/products`
- `GET /api/products/:slug`
- `POST /api/products` admin
- `PATCH /api/products/:id` admin
- `DELETE /api/products/:id` admin
- `GET /api/categories`
- `POST /api/categories` admin
- `PATCH /api/categories/:id` admin
- `DELETE /api/categories/:id` admin
- `POST /api/orders`
- `GET /api/orders/mine`
- `GET /api/orders` admin
- `PATCH /api/orders/:id/status` admin
- `GET /api/users` admin
- `GET /api/admin/stats` admin

## Checkout Flow

The checkout form creates the order and order items in PostgreSQL first. The backend returns a formatted WhatsApp message, the frontend encodes it, opens:

```text
https://wa.me/{VITE_STORE_WHATSAPP_NUMBER}?text={ENCODED_MESSAGE}
```

Then the cart is cleared after successful order creation.
