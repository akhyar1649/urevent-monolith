# urevent API

NestJS modular monolith for the urevent ticketing platform.

## Local setup

1. Copy `.env.example` to `.env` and set long secrets.
2. Start dependencies from the repository root:

```bash
docker compose up -d postgres redis
```

3. Create the database schema and seed demo data:

```bash
npm run prisma:migrate -- --name init
npm run prisma:seed
```

4. Start the API:

```bash
npm run dev
```

The API is available at `http://localhost:4000/api/v1` and Swagger at `http://localhost:4000/docs`.

Demo account from the seed:

- `dimas@example.com` / `Password123!`
- `raka@soracollective.id` / `Password123!`

## Core guarantees

- Access and refresh tokens use HTTP-only cookies; refresh tokens are rotated and stored hashed.
- Reservation inventory is updated with a conditional atomic PostgreSQL update, preventing overselling.
- Midtrans webhook signatures are verified and webhook events are idempotent.
- Paid orders move the reservation to `PAID`, increment sold inventory, and create one signed QR ticket per entitlement in one database transaction.
- Check-in uses an atomic `UNUSED → USED` transition, so duplicate scans are rejected.
- Redis and BullMQ are optional at boot; when configured, event catalog caching and post-payment jobs are enabled.

## Important endpoints

```text
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/refresh
GET  /api/v1/events
GET  /api/v1/events/:slug
POST /api/v1/reservations
POST /api/v1/orders
POST /api/v1/payments/:orderId
POST /api/v1/payments/midtrans/webhook
POST /api/v1/tickets/:code/check-in
GET  /api/v1/organizer/analytics
GET  /api/v1/health/ready
```
