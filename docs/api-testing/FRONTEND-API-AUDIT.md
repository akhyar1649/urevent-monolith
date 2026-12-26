# Frontend API integration audit

Tanggal audit: 23 September 2026

Dokumen ini mencatat pemeriksaan ulang pemakaian REST API pada frontend setelah matrix API dijalankan. Source of truth untuk path dan role adalah [API-CATALOG.md](./API-CATALOG.md).

## Ringkasan

- API client terpusat berada di `lib/api-client.ts` dan selalu memakai `credentials: "include"`.
- JWT tidak disimpan di localStorage; session dibaca melalui `GET /auth/me` dan refresh memakai `POST /auth/refresh`.
- Semua endpoint bisnis yang digunakan halaman frontend memakai prefix dari `NEXT_PUBLIC_API_URL` (`/api/v1`).
- Response Prisma `Decimal`, banner asset, ticket type, order/payment/ticket, dan notification sudah dinormalisasi di `lib/services.ts`.
- Endpoint yang tidak dipakai langsung oleh UI (`/health/live`, `/health`, `POST /organizer/profile`) tetap tersedia di backend untuk operasional atau pengembangan berikutnya.

## Mapping pemakaian

| Area frontend | Service | Endpoint yang diverifikasi | Status |
| --- | --- | --- | --- |
| Session | `auth-context.tsx` | `GET /auth/me`, `POST /auth/refresh`, `POST /auth/logout` | Sesuai |
| Login/register | `auth-card.tsx` | `POST /auth/login`, `POST /auth/register` | Sesuai |
| Forgot/reset password | `auth-card.tsx` | `POST /auth/forgot-password`, `POST /auth/reset-password` | Sesuai |
| Landing/catalog/detail | `eventService` | `GET /events`, `GET /events/:slug` | Sesuai |
| Organizer profile | `organizerService` | `GET /organizers/:slug` | Sesuai |
| Checkout | `reservationService`, `orderService`, `paymentService` | `POST/DELETE /reservations`, `POST /orders`, `POST /payments/:orderId` | Sesuai |
| Orders | `orderService` | `GET /me/orders`, `GET /orders/:id`, `GET /organizer/orders` | Sesuai |
| Ticket dan check-in | `ticketService` | `GET /tickets/:id`, `POST /tickets/:code/check-in` | Sesuai; signature dikirim |
| Organizer events | `eventService` | `GET/POST/PATCH /organizer/events`, `POST /organizer/events/:id/publish` | Sesuai |
| Ticket types | `eventService` | `POST /events/:id/ticket-types`, `PATCH /events/:id/ticket-types/:ticketTypeId` | Sesuai |
| Organizer analytics | `analyticsService` | `GET /organizer/analytics` | Sesuai |
| Profile | `profileService` | `GET/PATCH /me/profile` | Sesuai; email read-only |
| Notifications | `notificationService` | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` | Sesuai |
| Upload banner/avatar | `uploadService` | `POST /uploads/presign`, `PUT uploadUrl` | Sesuai |
| Admin | `adminService` | seluruh `GET /admin/*` dan dua endpoint moderation `PATCH` | Sesuai |
| Health | `healthService` | `GET /health/ready` | Sesuai |

## Perbaikan yang dilakukan saat audit

1. `normalizeEvent` memakai `organizer.name` ketika backend mengirim relasi organizer, sehingga tabel moderation dan kartu event tidak lagi bergantung pada field `organizerName` yang tidak selalu ada.
2. `normalizeOrder` membaca `nameSnapshot`, `price`, `customerName`, `customerEmail`, relasi event, payment, dan tickets dari shape NestJS/Prisma.
3. `notificationService` mengubah `readAt` menjadi boolean `read` yang dipakai komponen halaman notifikasi.
4. Check-in mengirim `eventId` dan `signature` sesuai DTO backend; response status dipetakan ke `VALID`, `ALREADY_USED`, `INVALID`, `WRONG_EVENT`, dan `EXPIRED`.
5. Checkout tidak menganggap callback browser sebagai bukti pembayaran. Setelah callback, halaman membaca ulang `GET /orders/:id`; order baru dianggap berhasil ketika status server `PAID`.
6. Upload hanya memakai `PUT` jika backend mengembalikan `uploadUrl`; mode storage lokal tetap dapat mengembalikan `publicUrl` atau fallback.

## Catatan operasional

- Query katalog dikirim sebagai `q`, `category`, `city`, `from`, `to`, `minPrice`, `maxPrice`, `page`, dan `pageSize` sesuai `ListEventsDto`.
- Request authenticated tidak pernah menambahkan bearer token dari browser storage.
- Jika access cookie kedaluwarsa, API client hanya melakukan satu refresh bersama untuk request yang bersamaan, lalu retry sekali.
- Jika refresh gagal, browser diarahkan ke `/login?next=...`.
- `POST /payments/:orderId` dapat mengembalikan `mode: "mock"` ketika credential Midtrans belum dipasang. Frontend menolak menampilkan pembayaran sebagai sukses pada mode tersebut.
- Backend saat ini menyediakan `GET /organizer/analytics`, tetapi belum memiliki endpoint export report. Tombol `Download report` membuat PDF A4 profesional dari metric analytics yang sudah diverifikasi dari API; tidak ada angka tambahan yang di-hardcode.
- Backend saat ini belum menyediakan endpoint export CSV khusus untuk order. Tombol `Export CSV` membuat file CSV dari hasil `GET /organizer/orders` yang sedang tampil setelah filter, termasuk reference, event, customer, total, status, payment method, waktu, dan jumlah ticket.
