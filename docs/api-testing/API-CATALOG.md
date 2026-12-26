# urevent API catalog

Base URL development: `http://localhost:4000/api/v1`  
Swagger UI: `http://localhost:4000/docs`  
Authentication: cookie `urevent_access` (HTTP-only). Refresh cookie: `urevent_refresh` pada path `/api/v1/auth`.

Semua body JSON memakai `Content-Type: application/json`. Global NestJS `ValidationPipe` memakai `transform`, `whitelist`, dan `forbidNonWhitelisted`; property yang tidak dikenal menghasilkan `400`.

## Status dan role

| Notasi | Arti |
|---|---|
| Public | Tidak membutuhkan cookie |
| Auth | Cookie access token valid |
| Customer | User login pemilik resource |
| Organizer | Role `ORGANIZER` |
| Staff | Role `STAFF` |
| Admin | Role `ADMIN` |
| Owner/Admin | Pemilik resource atau admin |

Error umum: `400` validation, `401` tidak login/token invalid, `403` role atau ownership, `404` resource tidak ditemukan, `409` conflict/business state, `429` throttling, `500` unexpected server error.

## Health dan documentation

| Method | URL | Auth | Parameter/body | Sukses |
|---|---|---|---|---|
| GET | `/health/live` | Public | — | `200 { status: "ok", service: "urevent-api" }` |
| GET | `/health/ready` | Public | — | `200`, database `ok`, Redis `PONG`/`disabled` |
| GET | `/health` | Public | — | `200`, live + readiness |
| GET | `/docs` | Public, di luar prefix | — | Swagger UI HTML `200` |

## Authentication

| Method | URL | Auth | Body | Sukses | Error/skenario |
|---|---|---|---|---|---|
| POST | `/auth/register` | Public | `email`, `name`, `password`, `phone?` | `201 { user }`, set access/refresh cookie | `400` invalid password/nama/property; `409` duplicate email |
| POST | `/auth/login` | Public | `email`, `password` | `201 { user }`, set cookie | `400` malformed body; `401` credentials salah |
| POST | `/auth/refresh` | Refresh cookie | — | `201 { user }`, rotate refresh token | `401` missing, expired, atau replayed token |
| POST | `/auth/logout` | Optional cookie | — | `201 { loggedOut: true }`, revoke refresh | Aman dipanggil tanpa cookie |
| GET | `/auth/me` | Auth | — | `200 { user }` | `401` |
| POST | `/auth/forgot-password` | Public | `email` | `201 { accepted: true, devToken? }` | `400` invalid email; user tidak ada tetap accepted |
| POST | `/auth/reset-password` | Public | `token`, `password` | `201 { reset: true }` | `400` password invalid; `401` token invalid/expired/used |

Password register/reset: minimal 8 karakter, satu uppercase, satu angka. `devToken` hanya muncul non-production.

## Public event discovery

| Method | URL | Auth | Parameter/body | Sukses | Error/skenario |
|---|---|---|---|---|---|
| GET | `/events` | Public | Query `q`, `category`, `city`, `from`, `to`, `minPrice`, `maxPrice`, `page=1`, `pageSize=20` | `200 { data, meta }`; hanya `PUBLISHED`/`ONGOING` | `400` tanggal/numeric/page invalid |
| GET | `/events/:slug` | Public | `slug` string | `200` event + ticket types | `404` slug/status tidak tersedia |
| GET | `/organizers/:slug` | Public | `slug` string | `200` profile + public events | `404` tidak ada atau suspended |

`GET /events` mendukung pencarian name, description, venue, city, organizer; filter category/city/date/price; response `meta` berisi `page`, `pageSize`, `total`, `totalPages`.

## Organizer profile dan event management

| Method | URL | Auth/RBAC | Parameter/body | Sukses | Error/skenario |
|---|---|---|---|---|---|
| GET | `/organizer/profile` | Auth | — | `200` profile aktif | `404` profile belum ada |
| POST | `/organizer/profile` | Auth | `name`, `slug`, `description?`, `logoKey?`, `contactEmail`, `socialLinks?` | `201`, upsert profile dan role user menjadi organizer | `400` DTO; `409` slug dipakai |
| PATCH | `/organizer/profile` | Auth | Partial field profile | `200` | `400` email/property invalid; `403` belum punya profile |
| GET | `/organizer/events` | Organizer/Admin | — | `200 { data, meta }` semua event milik organizer | `401/403` |
| POST | `/organizer/events` | Organizer/Admin | `name`, `slug`, `description`, `longDescription?`, `category`, `bannerKey?`, `startDate`, `endDate`, `venue`, `city`, `tags?`, `ticketTypes?[]` | `201` event draft | `400` missing/type/extra; `409` slug duplicate |
| PATCH | `/organizer/events/:id` | Owner/Admin | Partial event fields | `200` | `400` UUID/DTO; `403` bukan owner; `404` event |
| POST | `/organizer/events/:id/publish` | Owner/Admin | — | `201` published event | `400` UUID; `403/404`; `409` tanpa ticket type |
| POST | `/events/:id/ticket-types` | Owner/Admin | `name`, `price`, `quantity`, `salesStart`, `salesEnd`, `maxPurchase`, `status?` | `201` ticket type | `400` DTO/enum; `403/404` |
| PATCH | `/events/:id/ticket-types/:ticketTypeId` | Owner/Admin | Partial ticket fields | `200` | `400` UUID/DTO/enum; `404`; `409` quantity `< sold + reserved` |

Ticket status: `ACTIVE`, `INACTIVE`. Event status: `DRAFT`, `PUBLISHED`, `ONGOING`, `COMPLETED`, `CANCELLED`, `ARCHIVED`.

Banner upload flow: `POST /uploads/presign`, `PUT` file ke `uploadUrl` jika R2 aktif, lalu simpan `key` pada event/profile.

## Upload

| Method | URL | Auth | Body | Sukses | Error/skenario |
|---|---|---|---|---|---|
| POST | `/uploads/presign` | Auth | `folder`: `events|organizers|avatars|tickets`, `mimeType`, `size` bytes | `201`; `mode: metadata-only` tanpa R2 atau `mode: r2` dengan signed URL | `400` folder/mime/size invalid; `401` |

MIME yang diterima: `image/jpeg`, `image/png`, `image/webp`; ukuran maksimal 5 MiB.

## Reservation, order, dan payment

| Method | URL | Auth/RBAC | Parameter/body | Sukses | Error/skenario |
|---|---|---|---|---|---|
| POST | `/reservations` | Customer/Auth | `ticketTypeId` UUID, `quantity` integer | `201 RESERVED`, `expiresAt` +10 menit | `400` DTO/UUID; `409` sold out, max purchase, sales period/event invalid |
| GET | `/reservations/:id` | Owner | UUID reservation | `200` reservation | `400` malformed UUID; `404` bukan milik user |
| DELETE | `/reservations/:id` | Owner | UUID reservation | `200 CANCELLED`; cancel kedua aman | `400`; `403`; `404` |
| POST | `/orders` | Customer/Auth | `reservationId` UUID, `paymentMethod?` | `201 AWAITING_PAYMENT` + payment pending | `400`; `404` reservation; `409` expired/non-reserved |
| GET | `/orders/:id` | Owner/Admin | UUID order | `200` order/payment/tickets | `400`; `403`; `404` |
| GET | `/me/orders` | Auth | — | `200` array order user | `401` |
| GET | `/organizer/orders` | Organizer/Admin | — | `200` order event milik organizer / semua untuk admin | `401/403` |
| POST | `/payments/:orderId` | Auth, order owner | UUID order | `201` Snap payload; `mode: mock` jika key kosong, `mode: midtrans` jika configured | `400` UUID; `404`; `409` order bukan awaiting payment |
| POST | `/payments/midtrans/webhook` | Public + signature | `order_id`, `transaction_status`, `status_code`, `gross_amount`, `signature_key`, `transaction_id?`, `payment_type?`, `fraud_status?` | `201 { received, status }`; settlement membuat order `PAID` + ticket | `400` body; `401` signature; duplicate idempotent |

Status payment/order tidak boleh dipercaya dari callback browser; baca ulang order setelah webhook.

## Ticket dan check-in

| Method | URL | Auth/RBAC | Parameter/body | Sukses | Error/skenario |
|---|---|---|---|---|---|
| GET | `/tickets/:id` | Customer owner/Admin/Organizer/Staff | UUID ticket | `200` e-ticket + QR fields | `400` UUID; `403`; `404` |
| POST | `/tickets/:code/check-in` | Organizer/Staff/Admin | `eventId?` UUID, `signature` QR | HTTP `201` dengan business status `VALID` | `401/403`; `400` event UUID; business status `INVALID`, `WRONG_EVENT`, `EXPIRED`, `ALREADY_USED` |

Signature wajib ada dan harus cocok dengan HMAC ticket. Check-in menggunakan atomic update; scan kedua menghasilkan `ALREADY_USED` dan tidak membuat scan valid kedua.

## Notifications dan analytics

| Method | URL | Auth | Parameter/body | Sukses | Error/skenario |
|---|---|---|---|---|---|
| GET | `/notifications` | Auth | — | `200` max 100 notification terbaru | `401` |
| PATCH | `/notifications/:id/read` | Owner | UUID notification | `200` read notification | `400` UUID; `403`; `404` |
| POST | `/notifications/read-all` | Auth | — | `201 { updated }` | `401` |
| GET | `/organizer/analytics` | Auth organizer/admin | — | `200 grossRevenue, ticketsSold, remainingInventory, orders, paidOrders, checkIns` | `401`; `403` tanpa profile |

## Admin

Semua endpoint admin membutuhkan role `ADMIN`.

| Method | URL | Body/parameter | Sukses | Error/skenario |
|---|---|---|---|---|
| GET | `/admin/users` | — | `200` users | `401/403` |
| GET | `/admin/organizers` | — | `200` organizer profiles | `401/403` |
| GET | `/admin/events` | — | `200` events | `401/403` |
| GET | `/admin/transactions` | — | `200` orders/payment | `401/403` |
| GET | `/admin/refunds` | — | `200` refund requests | `401/403` |
| GET | `/admin/audit-logs` | — | `200` max 200 logs | `401/403` |
| PATCH | `/admin/events/:id/status` | UUID + `{ status }` | `200`, audit log | `400` UUID/enum; `404` |
| PATCH | `/admin/organizers/:id/status` | UUID + `{ status }` | `200`, audit log | `400` UUID/enum; `404` |

## Contract notes

- Cookie development memakai `localhost`/same-site `lax`; production memakai `secure` sesuai `NODE_ENV`.
- Query/body property asing ditolak oleh `forbidNonWhitelisted`.
- ID Prisma yang berupa UUID divalidasi lebih awal dengan `ParseUUIDPipe`, sehingga malformed UUID menjadi `400`, bukan Prisma `500`.
- Cache list event di-invalidate setelah create/update/publish/ticket mutation agar event baru langsung terlihat di public catalog.
