# Demo seed data

Seed dijalankan melalui `npm run api:seed` dan aman dijalankan berulang kali. Record demo menggunakan slug, reference, code, serta UUID stabil sehingga tidak menggandakan data.

## Accounts

| Role | Email | Password |
| --- | --- | --- |
| Customer | `dimas@example.com` | `Password123!` |
| Organizer | `raka@soracollective.id` | `Password123!` |
| Staff | `staff@example.com` | `Password123!` |
| Admin | `admin@example.com` | `Password123!` |
| Organizer tambahan | `nara@ruangsenja.id` | `Password123!` |

## Events dan ticket types

- `sunset-sessions-vol-04` — Jakarta, Music, 2 ticket types.
- `night-market-atelier` — Bandung, Community, 2 ticket types.
- `studio-future-design-sound` — Jakarta, Workshop, 2 ticket types.
- `bromo-dawn-weekender` — Malang, Travel, 1 ticket type.

Semua event berada pada status `PUBLISHED` dengan sales period aktif berdasarkan tanggal demo 23 September 2026. Sunset Sessions memiliki 2 tiket terjual untuk data order paid; Night Market memiliki 2 tiket reserved untuk order awaiting payment.

## Customer purchase scenarios

| Reference | Status order | Payment | Isi |
| --- | --- | --- | --- |
| `UREV-SEED-PAID-001` | `PAID` | `SUCCESS` via QRIS | 2 Regular Pass, 2 e-ticket |
| `UREV-SEED-PENDING-001` | `AWAITING_PAYMENT` | `PENDING` via GOPAY | 2 Early Entry, reservation masih aktif |
| `UREV-SEED-FAILED-001` | `FAILED` | `FAILED` via QRIS | contoh transaksi gagal tanpa ticket |

Ticket demo:

- `URV-SEED-PAID01` — `UNUSED`, cocok untuk mencoba check-in valid.
- `URV-SEED-PAID02` — `USED`, cocok untuk mencoba `ALREADY_USED`.

Check-in tetap memerlukan `eventId` dan HMAC `signature` sesuai aturan API. Signature ikut dikembalikan oleh `GET /tickets/:id` untuk integrasi QR scanner; UI manual menerima keduanya.

## Operational data

- 4 in-app notifications untuk customer.
- 3 audit logs untuk event publish, payment capture, dan moderation.
- 1 valid ticket scan untuk ticket `URV-SEED-PAID02`.
- 1 refund request `PENDING` senilai Rp175.000 pada order paid.

