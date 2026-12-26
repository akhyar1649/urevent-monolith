# urevent API testing

Folder ini berisi katalog REST API dan matrix test backend urevent. Pengujian dilakukan terhadap NestJS API, PostgreSQL, Redis, cookie HTTP-only, Prisma, dan alur webhook Midtrans.

## Menjalankan test

Terminal 1 — jalankan dependency database dan Redis sesuai environment `apps/api/.env`, kemudian jalankan API:

```bash
cd apps/api
PORT=4001 WEB_ORIGIN=http://localhost:3000 \
MIDTRANS_SERVER_KEY=test-server-key \
TICKET_SIGNING_SECRET=test-ticket-secret \
npm run start
```

Terminal 2:

```bash
API_URL=http://127.0.0.1:4001/api/v1 ./docs/api-testing/run-api-matrix.sh
```

Script memakai data uji sementara, cookie jar lokal di `/tmp`, membuat event/order/ticket untuk menguji webhook dan check-in, lalu membersihkan data tersebut. Jangan jalankan terhadap database production.

## Dokumentasi

- [`API-CATALOG.md`](./API-CATALOG.md) — seluruh 48 route API, auth/RBAC, parameter, body, dan response/error penting.
- [`RESULTS-2026-09-23.md`](./RESULTS-2026-09-23.md) — hasil matrix test aktual dan bug yang diperbaiki.
- [`run-api-matrix.sh`](./run-api-matrix.sh) — reproducible API test runner.

Swagger UI tersedia di `/docs`, bukan `/api/v1/docs`. Base REST API tetap `/api/v1`.
