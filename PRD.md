# Product Requirements Document (PRD)
## urevent — Event Ticketing & Booking Platform

**Document Version:** 1.0  
**Product Name:** urevent  
**Product Type:** Web Application  
**Category:** Event Discovery, Ticketing & Booking  
**Primary Platform:** Web Responsive  
**Target Market:** Indonesia  
**Status:** MVP Planning

---

# 1. Product Overview

## 1.1 Product Description

**urevent** adalah platform web untuk menemukan, membuat, menjual, membeli, dan mengelola tiket event secara online.

Platform mempertemukan dua kelompok utama: **pengunjung/customer** yang ingin menemukan dan membeli tiket event, serta **organizer** yang ingin mempublikasikan event, mengelola kapasitas tiket, menerima pembayaran, melakukan check-in peserta, dan memantau performa penjualan.

Customer dapat mencari event, melihat detail acara, memilih kategori tiket, melakukan checkout melalui payment gateway, kemudian menerima **e-ticket dengan QR Code** setelah pembayaran berhasil.

Organizer dapat membuat dan mempublikasikan event, menentukan jenis serta stok tiket, mengunggah banner, memonitor transaksi, melihat analytics penjualan, serta memvalidasi QR ticket pada hari penyelenggaraan.

urevent dirancang bukan hanya sebagai aplikasi CRUD, tetapi sebagai sistem ticketing dengan kebutuhan engineering nyata seperti **concurrent ticket purchasing, inventory reservation, payment webhook, idempotency, caching, asynchronous jobs, object storage, rate limiting, observability, dan autoscaling**.

---

# 2. Product Vision

Membangun platform ticketing yang memungkinkan siapa pun menemukan maupun menyelenggarakan event dengan proses pembelian tiket yang cepat, aman, transparan, dan dapat diandalkan.

Dalam jangka panjang, urevent diharapkan menjadi platform yang menangani seluruh lifecycle sebuah event:

**Discovery → Booking → Payment → Ticket → Check-in → Analytics.**

---

# 3. Problem Statement

## Customer

Calon peserta event sering harus menemukan informasi acara melalui berbagai platform berbeda. Informasi event, pembayaran, konfirmasi transaksi, dan tiket terkadang berada di channel yang terpisah.

Customer membutuhkan satu platform yang dapat menyediakan informasi event sekaligus menyelesaikan proses pembelian tiket hingga mendapatkan e-ticket.

## Organizer

Organizer membutuhkan sistem untuk mengelola event tanpa harus membangun infrastructure ticketing sendiri.

Masalah yang harus diselesaikan antara lain pengelolaan stok tiket, pembayaran, duplicate payment notifications, overselling saat banyak customer checkout bersamaan, distribusi tiket, validasi tiket di venue, dan monitoring penjualan.

---

# 4. Product Goals

| Goal | Description |
|---|---|
| Event Discovery | Memudahkan pengguna menemukan event yang relevan |
| Simple Checkout | Memberikan proses pemesanan tiket yang singkat dan jelas |
| Reliable Inventory | Mencegah overselling ketika terjadi concurrent checkout |
| Secure Payment | Memastikan status pembayaran hanya berasal dari sumber terpercaya |
| Digital Ticketing | Memberikan e-ticket QR setelah transaksi berhasil |
| Organizer Tools | Memberikan alat end-to-end untuk pengelolaan event |
| Reliable Check-in | Mencegah QR ticket digunakan lebih dari satu kali |
| Scalability | Sistem mampu berkembang tanpa redesign besar |
| Observability | Kondisi sistem dapat dipantau melalui metrics, logs, dan tracing |

---

# 5. Non-Goals for MVP

urevent versi MVP tidak ditujukan untuk langsung menjadi platform enterprise berskala nasional.

Fitur seperti marketplace payout kompleks, recommendation engine berbasis machine learning, dynamic pricing, seating map interaktif, multi-currency, native mobile application, dan microservices architecture tidak menjadi kebutuhan awal.

Architecture awal menggunakan **modular monolith** agar development, deployment, testing, dan debugging tetap sederhana tanpa mengorbankan struktur domain.

---

# 6. Target Users

| User | Description | Primary Need |
|---|---|---|
| Customer | Pengguna yang mencari dan membeli tiket | Menemukan event dan membeli tiket dengan mudah |
| Organizer | Individu atau organisasi penyelenggara acara | Membuat event dan mengelola penjualan tiket |
| Event Staff | Petugas saat event berlangsung | Melakukan validasi/check-in QR ticket |
| Administrator | Operator platform urevent | Mengawasi user, organizer, event, dan transaksi |

---

# 7. User Roles & Permissions

## CUSTOMER

Customer dapat melakukan registrasi dan login, mengelola profil, mencari event, melihat detail event, melakukan checkout, membayar order, melihat transaction history, mengakses e-ticket, serta menerima notification.

## ORGANIZER

Organizer mendapatkan seluruh permission customer ditambah kemampuan membuat event, mengedit event, membuat ticket type, menentukan harga serta inventory, mempublikasikan event, melihat order, melihat analytics, dan melakukan ticket check-in.

## ADMIN

Administrator dapat mengelola user, organizer, event, transaction, moderation, refund request, audit activity, serta operational dashboard.

---

# 8. Core User Journey

### Customer Journey

```text
Discover Event
      ↓
Event Detail
      ↓
Select Ticket
      ↓
Reserve Ticket
      ↓
Checkout
      ↓
Payment
      ↓
Payment Verification
      ↓
Order Paid
      ↓
Generate Ticket
      ↓
Receive QR Ticket
      ↓
Event Check-in
```

### Organizer Journey

```text
Register
   ↓
Create Organizer Profile
   ↓
Create Event
   ↓
Upload Banner
   ↓
Configure Ticket Types
   ↓
Publish Event
   ↓
Receive Orders
   ↓
Monitor Sales
   ↓
Event Day
   ↓
Scan QR Tickets
   ↓
Review Analytics
```

---

# 9. MVP Feature Requirements

## 9.1 Authentication

Sistem harus menyediakan registrasi menggunakan email dan password.

Sistem harus menyediakan login, logout, refresh session, forgot password, dan reset password.

Authentication menggunakan secure HTTP-only cookies dan refresh-token rotation.

Password harus disimpan menggunakan secure hashing seperti Argon2.

OAuth Google dapat ditambahkan sebagai authentication provider.

### Acceptance Criteria

User berhasil membuat akun menggunakan email yang belum terdaftar.

User tidak dapat login menggunakan password salah.

Access token yang expired dapat diperbarui menggunakan refresh token yang valid.

User tanpa role organizer tidak dapat mengakses organizer endpoints.

---

# 10. User Profile

Customer dapat melihat dan memperbarui nama, avatar, nomor telepon, dan informasi akun.

Avatar disimpan pada object storage dan database hanya menyimpan metadata atau object URL.

---

# 11. Organizer Profile

User dapat mendaftarkan dirinya sebagai organizer.

Organizer profile menyimpan data seperti:

| Field | Description |
|---|---|
| Organizer Name | Nama organizer |
| Slug | URL identifier |
| Description | Tentang organizer |
| Logo | Organizer image |
| Contact Email | Email komunikasi |
| Social Links | Link sosial media |
| Status | Active / Suspended |

---

# 12. Event Management

Organizer dapat membuat draft event dengan informasi:

| Field | Required |
|---|---|
| Event Name | Yes |
| Slug | Yes |
| Description | Yes |
| Category | Yes |
| Banner | Yes |
| Start Date | Yes |
| End Date | Yes |
| Venue | Yes |
| Organizer | Yes |
| Status | Yes |

Lifecycle event:

```text
DRAFT
  ↓
PUBLISHED
  ↓
ONGOING
  ↓
COMPLETED
```

Additional states:

```text
CANCELLED
ARCHIVED
```

Event yang masih berstatus draft tidak boleh terlihat pada public event catalog.

---

# 13. Event Discovery

Customer dapat melihat halaman daftar event dan detail event.

Event catalog mendukung pencarian berdasarkan nama event, description, location, category, dan organizer.

MVP menggunakan PostgreSQL Full-Text Search.

Filtering dapat mendukung category, city/location, date, dan price range.

Public route utama:

```text
/events
/events/:slug
```

---

# 14. Ticket Types

Organizer dapat membuat beberapa jenis tiket dalam sebuah event.

Contoh:

```text
Early Bird
Regular
VIP
```

Setiap ticket type memiliki:

| Field | Description |
|---|---|
| Name | Nama tiket |
| Price | Harga |
| Quantity | Total inventory |
| Sales Start | Mulai penjualan |
| Sales End | Akhir penjualan |
| Max Purchase | Batas per transaksi |
| Status | Active / Inactive |

---

# 15. Ticket Reservation

Ticket reservation merupakan critical feature urevent.

Ketika customer masuk ke checkout, sistem harus melakukan temporary reservation agar inventory tidak dibeli oleh customer lain secara bersamaan.

Reservation lifecycle:

```text
AVAILABLE
    ↓
RESERVED
    ↓
PAID
```

Jika pembayaran tidak selesai:

```text
RESERVED
    ↓
EXPIRED
    ↓
STOCK RELEASED
```

Default reservation TTL:

**10 minutes / 600 seconds.**

Redis dapat menyimpan temporary reservation state.

Contoh key:

```text
ticket-hold:{ticketTypeId}:{reservationId}
```

Database transaction dan atomic inventory operation digunakan untuk memastikan confirmed ticket tidak pernah melebihi available inventory.

---

# 16. Checkout & Order

Customer dapat memilih ticket type dan quantity.

Backend melakukan validasi terhadap availability, purchase limit, ticket sales period, event status, dan reservation status.

Order lifecycle:

```text
PENDING
   ↓
AWAITING_PAYMENT
   ↓
PAID
```

Alternative states:

```text
EXPIRED
CANCELLED
REFUNDED
FAILED
```

Order harus memiliki unique identifier yang tidak mudah ditebak.

---

# 17. Payment

Payment MVP menggunakan **Midtrans Sandbox / Midtrans Snap**.

Flow:

```text
Customer
   ↓
Create Order
   ↓
Backend
   ↓
Create Midtrans Transaction
   ↓
Snap Token
   ↓
Frontend Payment UI
```

Status payment tidak boleh ditentukan berdasarkan response frontend.

Source of truth berasal dari verified payment webhook.

Webhook flow:

```text
Midtrans
   ↓
POST /api/v1/payments/midtrans/webhook
   ↓
Signature Verification
   ↓
Idempotency Check
   ↓
Database Transaction
   ↓
Update Payment
   ↓
Update Order
   ↓
Create Background Jobs
```

Webhook harus idempotent sehingga notification yang sama dapat diterima berkali-kali tanpa menghasilkan duplicate tickets atau duplicate state transition.

---

# 18. E-Ticket

Setelah order berubah menjadi PAID, system membuat ticket untuk masing-masing entitlement yang dibeli.

Ticket memiliki QR code.

QR payload tidak boleh hanya berisi sequential ticket ID.

Payload harus memiliki signed value seperti:

```text
ticketId
eventId
nonce
signature
```

Signature dapat menggunakan HMAC.

Ticket dapat ditampilkan langsung di web dan dapat dikirim melalui email.

Future iteration dapat menyediakan downloadable PDF ticket.

---

# 19. Ticket Check-in

Organizer atau event staff dapat melakukan scan QR.

API:

```text
POST /api/v1/tickets/:code/check-in
```

Backend harus memverifikasi signature QR, ticket validity, event, ticket status, dan apakah ticket sudah pernah digunakan.

Lifecycle:

```text
UNUSED
   ↓
USED
```

Operation harus atomic sehingga dua scanner tidak dapat melakukan valid check-in terhadap ticket yang sama.

Response scan harus menampilkan status yang mudah dipahami:

```text
VALID
ALREADY_USED
INVALID
WRONG_EVENT
EXPIRED
```

---

# 20. Organizer Dashboard

Organizer dashboard menyediakan ringkasan:

| Metric | Description |
|---|---|
| Gross Revenue | Nilai transaksi |
| Tickets Sold | Jumlah tiket terjual |
| Remaining Inventory | Tiket yang belum terjual |
| Orders | Total order |
| Paid Orders | Successful payments |
| Recent Orders | Transaksi terbaru |
| Check-ins | Peserta yang telah hadir |

Analytics dapat ditampilkan menggunakan chart library seperti Recharts.

---

# 21. Admin Dashboard

Administrator dapat mengakses informasi user, organizer, events, transactions, payment status, ticket sales, refund requests, system reports, dan audit logs.

Admin dapat menonaktifkan event atau organizer jika diperlukan.

Semua privileged operations harus dicatat pada audit log.

---

# 22. Notifications

urevent menyediakan notification melalui:

```text
EMAIL
IN_APP
```

Event notification:

| Trigger | Notification |
|---|---|
| PAYMENT_SUCCESS | Pembayaran berhasil |
| TICKET_CREATED | Ticket tersedia |
| EVENT_REMINDER | Pengingat event |
| EVENT_CANCELLED | Event dibatalkan |
| REFUND_PROCESSED | Refund diproses |

Email dan non-critical processing harus dikerjakan secara asynchronous.

---

# 23. Background Jobs

Queue menggunakan **BullMQ + Redis**.

API tidak perlu menunggu pekerjaan seperti QR generation atau email selesai.

Flow:

```text
Payment Webhook
       ↓
Database Transaction
       ↓
Queue
       ├── ticket.generate
       ├── ticket.email
       └── notification.send
```

Worker melakukan pekerjaan secara asynchronous dengan retry strategy untuk temporary failures.

---

# 24. Media & Object Storage

Event banner, organizer logo, user avatar, ticket asset, dan future PDF ticket disimpan menggunakan **Cloudflare R2**.

Database tidak menyimpan binary file.

Database hanya menyimpan metadata seperti:

```json
{
  "key": "events/event-id/banner.webp",
  "mimeType": "image/webp",
  "size": 283921
}
```

Upload dilakukan menggunakan presigned URL:

```text
Frontend
   ↓
Request Signed URL
   ↓
Backend
   ↓
Signed URL
   ↓
Frontend
   ↓
Cloudflare R2
```

---

# 25. Image Processing

Uploaded event banner dapat diproses oleh worker menggunakan Sharp.

Output:

```text
original
large.webp
medium.webp
thumbnail.webp
```

Tujuan image processing adalah mengurangi payload dan meningkatkan web performance.

---

# 26. Caching Strategy

Redis menggunakan cache-aside strategy.

Candidates:

```text
event:list:featured
event:{id}
event:{slug}
organizer:{id}:events
```

Flow:

```text
Request
   ↓
Redis
 ┌───────┴────────┐
Cache Hit      Cache Miss
   ↓                ↓
Response        PostgreSQL
                    ↓
                  Redis
                    ↓
                 Response
```

Default TTL event catalog dapat dimulai dari 5 menit dan disesuaikan berdasarkan hasil monitoring.

---

# 27. Rate Limiting

Distributed rate limiting menggunakan Redis.

Baseline limit:

| Endpoint | Example Limit |
|---|---:|
| Login | 10 req/min/IP |
| Checkout | 20 req/min/user |
| Search | 60 req/min |
| Webhook | Protected by verification rules |

Sliding-window algorithm dapat digunakan untuk meningkatkan fairness.

---

# 28. Security Requirements

Security baseline mencakup authentication dengan HTTP-only cookies, secure cookies di production, SameSite policy, password hashing Argon2, refresh-token rotation, RBAC, CSRF protection jika diperlukan sesuai authentication flow, strict CORS allowlist, security headers melalui Helmet, request validation, parameterized database queries, webhook signature verification, MIME validation, upload size limit, signed upload URLs, rate limiting, secrets management melalui environment variables, audit logging, serta optional Cloudflare Turnstile pada sensitive public forms.

---

# 29. Architecture

urevent menggunakan modular monolith.

```text
                           INTERNET
                               │
                               ▼
                      ┌─────────────────┐
                      │   Cloudflare    │
                      │ DNS / CDN / WAF │
                      └────────┬────────┘
                               │
                  ┌────────────┴───────────┐
                  │                        │
                  ▼                        ▼
              urevent.com          api.urevent.com
                  │                        │
                  ▼                        ▼
              Next.js                 NestJS API
              Vercel                 Cloud Run
                                           │
                           ┌───────────────┼───────────────┐
                           │               │               │
                           ▼               ▼               ▼
                      PostgreSQL         Redis            R2
                         Neon           Upstash      Cloudflare R2
                                           │
                                           ▼
                                         BullMQ
                                           │
                                           ▼
                                         Worker
```

---

# 30. Recommended Technology Stack

| Layer | Technology |
|---|---|
| Language | TypeScript |
| Frontend | Next.js + React |
| UI | Tailwind CSS + shadcn/ui |
| Server State | TanStack Query |
| Form | React Hook Form |
| Validation | Zod |
| Backend | NestJS |
| API | REST |
| Documentation | Swagger / OpenAPI |
| Database | PostgreSQL |
| ORM | Prisma |
| Cache | Redis / Upstash |
| Queue | BullMQ |
| Storage | Cloudflare R2 |
| Image Processing | Sharp |
| Payment | Midtrans |
| Authentication | JWT + Refresh Token |
| Password | Argon2 |
| Container | Docker |
| Local Proxy | Nginx |
| Frontend Hosting | Vercel |
| Backend Hosting | Google Cloud Run |
| CDN / DNS / WAF | Cloudflare |
| CI/CD | GitHub Actions |
| Telemetry | OpenTelemetry |
| Monitoring | Grafana Cloud |
| E2E Testing | Playwright |
| Load Testing | k6 |

---

# 31. Core Database Entities

```text
User
OrganizerProfile
Event
Venue
TicketType
Reservation
Order
OrderItem
Payment
Ticket
TicketScan
Notification
AuditLog
Media
```

High-level relationship:

```text
User
 │
 ├──────── Orders
 │
 └──────── OrganizerProfile
                │
                └──────── Events
                           │
                           ├──────── TicketTypes
                           │
                           └──────── Venue

Order
 │
 ├──────── OrderItems
 ├──────── Payment
 └──────── Tickets

Ticket
 │
 └──────── TicketScan
```

---

# 32. Suggested API Structure

Base URL:

```text
/api/v1
```

Example endpoints:

```text
POST   /auth/register
POST   /auth/login
POST   /auth/logout
POST   /auth/refresh

GET    /events
GET    /events/:slug

POST   /organizer/events
PATCH  /organizer/events/:id
POST   /organizer/events/:id/publish

POST   /events/:id/ticket-types

POST   /reservations
DELETE /reservations/:id

POST   /orders
GET    /orders/:id
GET    /me/orders

POST   /payments/midtrans/webhook

GET    /tickets/:id
POST   /tickets/:code/check-in

GET    /organizer/analytics
GET    /notifications
```

Interactive API documentation tersedia melalui:

```text
api.urevent.com/docs
```

---

# 33. Monorepo Structure

```text
urevent/
│
├── apps/
│   ├── web/
│   │   └── Next.js
│   │
│   ├── api/
│   │   └── NestJS
│   │
│   └── worker/
│       └── BullMQ
│
├── packages/
│   ├── ui/
│   ├── types/
│   ├── config/
│   └── eslint-config/
│
├── infrastructure/
│   ├── docker/
│   ├── nginx/
│   └── k6/
│
├── docs/
│   ├── architecture/
│   ├── api/
│   └── diagrams/
│
├── .github/
│   └── workflows/
│
└── docker-compose.yml
```

Workspace dapat menggunakan pnpm workspace dan Turborepo.

---

# 34. Backend Module Structure

```text
src/
│
├── auth/
├── users/
├── organizers/
├── events/
├── venues/
├── ticket-types/
├── reservations/
├── orders/
├── payments/
├── tickets/
├── check-ins/
├── notifications/
├── uploads/
├── analytics/
├── admin/
├── audit/
│
├── common/
├── config/
├── database/
├── cache/
└── queue/
```

Application diorganisasikan berdasarkan business domain, bukan hanya berdasarkan tipe file.

---

# 35. Non-Functional Requirements

| Area | Requirement |
|---|---|
| Availability | Service harus memiliki health/readiness checks |
| Performance | Frequently accessed event data dapat di-cache |
| Reliability | Payment webhook harus idempotent |
| Consistency | Inventory tidak boleh oversold |
| Security | Sensitive endpoints memerlukan authentication + authorization |
| Scalability | API production harus stateless |
| Storage | Upload tidak disimpan pada local container filesystem |
| Observability | Logs, metrics, traces tersedia |
| Maintainability | Business domain dipisahkan dalam modules |
| Portability | Backend dapat dijalankan menggunakan Docker |
| API Contract | REST API terdokumentasi melalui OpenAPI |

---

# 36. Observability

Health endpoints:

```text
GET /health
GET /health/live
GET /health/ready
```

Metrics utama:

| Metric | Purpose |
|---|---|
| Requests/sec | Traffic |
| P50 Latency | Typical performance |
| P95 Latency | Tail latency |
| P99 Latency | Worst-case latency |
| HTTP 5xx | Application reliability |
| DB Query Latency | Database health |
| Cache Hit Ratio | Redis effectiveness |
| Queue Depth | Worker backlog |
| Job Failure Rate | Async reliability |
| Checkout Failure Rate | Business reliability |

Structured logging dan OpenTelemetry digunakan untuk tracing request lintas API, database, dan workers.

---

# 37. Testing Strategy

Testing difokuskan terutama pada business-critical scenarios.

Critical scenarios meliputi concurrent checkout, ticket overselling prevention, expired reservation, successful payment webhook, duplicate webhook, invalid webhook signature, queue retry, QR double scan, RBAC enforcement, upload validation, rate limiting, dan checkout under load.

Tools:

| Type | Tool |
|---|---|
| Unit Test | Vitest / Jest |
| API Integration | Supertest |
| Frontend Test | Testing Library |
| E2E | Playwright |
| API Manual Test | Bruno / Postman |
| Load Test | k6 |

---

# 38. CI/CD

Pull Request pipeline:

```text
Pull Request
     ↓
Lint
     ↓
Type Check
     ↓
Unit Tests
     ↓
Integration Tests
     ↓
Build
```

Production deployment:

```text
Merge Main
     ↓
Tests
     ↓
Docker Build
     ↓
Container Registry
     ↓
Cloud Run Deployment
```

Frontend dapat menggunakan automatic deployment melalui Vercel.

---

# 39. Product Success Metrics

MVP success tidak hanya diukur melalui jumlah fitur.

| Metric | Target Direction |
|---|---|
| Event Detail → Checkout Conversion | Increase |
| Checkout Completion Rate | Increase |
| Payment Success Rate | High |
| Duplicate Ticket Issuance | 0 |
| Ticket Overselling | 0 |
| Duplicate Successful Check-in | 0 |
| P95 API Latency | Low |
| API 5xx Rate | Low |
| Cache Hit Ratio | Increase |
| Failed Background Jobs | Low |

---

# 40. Performance Demonstration

urevent dapat memiliki halaman engineering khusus:

```text
/engineering
```

Halaman ini menampilkan architecture diagram, infrastructure, k6 benchmark, concurrency test, caching improvement, queue architecture, payment flow, dan observability metrics.

Contoh benchmark:

| Metric | Without Redis | With Redis |
|---|---:|---:|
| P95 Latency | Benchmark result | Benchmark result |
| Throughput | Benchmark result | Benchmark result |
| DB Queries | Benchmark result | Benchmark result |
| Error Rate | Benchmark result | Benchmark result |

Angka hanya boleh ditampilkan setelah benar-benar diperoleh melalui load test.

---

# 41. Flash Sale Engineering Scenario

Advanced demonstration dapat mensimulasikan:

```text
100 Tickets
1000 Concurrent Users
```

Tujuannya adalah membuktikan bahwa sistem tetap menjaga inventory consistency.

System harus menunjukkan bahwa:

```text
Confirmed Tickets <= Available Inventory
```

dan:

```text
Oversold Tickets = 0
```

Scenario ini menguji database transaction, Redis reservation, rate limiting, autoscaling, idempotency, dan queue processing.

---

# 42. Development Roadmap

| Phase | Scope |
|---|---|
| Phase 1 — Core MVP | Auth, RBAC, event CRUD, ticket type, checkout, Midtrans Sandbox, order history, QR ticket, organizer dashboard |
| Phase 2 — Infrastructure | Neon PostgreSQL, Cloudflare R2, Redis, Docker, domain, Vercel, Cloud Run, CI/CD |
| Phase 3 — Backend Engineering | Caching, BullMQ, workers, payment idempotency, ticket reservation TTL, concurrency control |
| Phase 4 — Production Quality | Logging, tracing, Grafana, health checks, security hardening, rate limiting, audit log |
| Phase 5 — Scale Demonstration | Nginx local replicas, k6, cache benchmarking, Cloud Run autoscaling |
| Phase 6 — Product Expansion | Favorites, reviews, promo codes, refund, advanced analytics, SSE notification, PWA check-in, recommendations |

---

# 43. Future Features

Setelah core platform stabil, urevent dapat dikembangkan dengan favorite event, promo/voucher, event reviews, refund workflow, organizer verification, event reminder, SSE realtime notifications, PWA ticket scanner, advanced search, recommendation engine, attendee export, recurring events, private events, waitlist, affiliate tracking, seat selection, dan organizer payout.

---

# 44. Definition of MVP Done

MVP dianggap selesai ketika seorang organizer dapat membuat dan mempublikasikan event, membuat ticket inventory, menerima order dari customer, customer dapat melakukan pembayaran melalui Midtrans Sandbox, verified webhook mengubah order menjadi paid secara idempotent, system menghasilkan QR ticket, customer dapat mengakses ticket tersebut, organizer dapat melakukan check-in, duplicate check-in ditolak, concurrent checkout tidak menghasilkan overselling, aplikasi production dapat diakses melalui domain publik, dan core system memiliki monitoring serta automated deployment.

---

# 45. Product Positioning

**urevent** bukan sekadar website listing event.

urevent adalah **end-to-end event ticketing platform** yang menghubungkan event discovery, ticket inventory, payment, asynchronous ticket generation, digital ticketing, QR check-in, organizer analytics, dan production-grade infrastructure dalam satu produk.

### Short Description

> **urevent adalah platform event ticketing dan booking berbasis web yang memungkinkan pengguna menemukan dan membeli tiket event dengan mudah, sekaligus membantu organizer membuat event, mengelola penjualan, menerima pembayaran, menerbitkan QR e-ticket, dan melakukan check-in peserta secara real-time.**

### Portfolio Description

> **urevent is a production-oriented event ticketing and booking platform built with Next.js, NestJS, PostgreSQL, Redis, BullMQ, Cloudflare R2, and Midtrans. It demonstrates real-world backend engineering challenges including concurrent ticket reservation, payment webhook idempotency, asynchronous job processing, QR ticket validation, caching, observability, containerized deployment, and scalable cloud infrastructure.**
