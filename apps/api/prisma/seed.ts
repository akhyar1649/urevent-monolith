import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, EventStatus, TicketTypeStatus, UserRole, OrderStatus, PaymentStatus, ReservationStatus, TicketStatus, RefundStatus } from "@prisma/client";
import argon2 from "argon2";
import { createHmac } from "node:crypto";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required to seed the database");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const password = "Password123!";
const ticketSigningSecret = process.env.TICKET_SIGNING_SECRET ?? process.env.JWT_ACCESS_SECRET ?? "replace-with-a-long-ticket-signing-secret";

const ids = {
  ticketTypes: {
    sunsetRegular: "00000000-0000-4000-8000-000000000001",
    sunsetVip: "00000000-0000-4000-8000-000000000002",
    nightMarketEarly: "00000000-0000-4000-8000-000000000003",
    nightMarketVip: "00000000-0000-4000-8000-000000000004",
    studioGeneral: "00000000-0000-4000-8000-000000000005",
    studioPremium: "00000000-0000-4000-8000-000000000006",
    bromoGeneral: "00000000-0000-4000-8000-000000000007",
  },
  reservations: {
    paid: "00000000-0000-4000-8000-000000000101",
    awaiting: "00000000-0000-4000-8000-000000000102",
    failed: "00000000-0000-4000-8000-000000000103",
  },
  orders: {
    paid: "00000000-0000-4000-8000-000000000201",
    awaiting: "00000000-0000-4000-8000-000000000202",
    failed: "00000000-0000-4000-8000-000000000203",
  },
  payments: {
    paid: "00000000-0000-4000-8000-000000000301",
    awaiting: "00000000-0000-4000-8000-000000000302",
    failed: "00000000-0000-4000-8000-000000000303",
  },
  tickets: {
    paidOne: "00000000-0000-4000-8000-000000000401",
    paidTwo: "00000000-0000-4000-8000-000000000402",
  },
  ticketScans: {
    paidTwo: "00000000-0000-4000-8000-000000000403",
  },
  refunds: {
    paid: "00000000-0000-4000-8000-000000000701",
  },
  notifications: {
    welcome: "00000000-0000-4000-8000-000000000501",
    paid: "00000000-0000-4000-8000-000000000502",
    ticket: "00000000-0000-4000-8000-000000000503",
    reminder: "00000000-0000-4000-8000-000000000504",
  },
  auditLogs: {
    eventPublished: "00000000-0000-4000-8000-000000000601",
    paymentCaptured: "00000000-0000-4000-8000-000000000602",
    moderation: "00000000-0000-4000-8000-000000000603",
  },
} as const;

type TicketTypeSeed = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  sold?: number;
  reserved?: number;
  salesStart: string;
  salesEnd: string;
  maxPurchase: number;
  status?: TicketTypeStatus;
};

type EventSeed = {
  slug: string;
  name: string;
  description: string;
  longDescription: string;
  category: string;
  startDate: string;
  endDate: string;
  venue: string;
  city: string;
  status: EventStatus;
  organizerId: string;
  createdById: string;
  tags: string[];
  ticketTypes: TicketTypeSeed[];
};

function signedTicket(code: string, eventId: string, nonce: string) {
  return createHmac("sha256", ticketSigningSecret).update(`${code}:${eventId}:${nonce}`).digest("hex");
}

async function ensureTicketType(eventId: string, seed: TicketTypeSeed) {
  const existingById = await prisma.ticketType.findUnique({ where: { id: seed.id } });
  const existingByName = existingById ?? await prisma.ticketType.findFirst({ where: { eventId, name: seed.name } });
  const data = {
    eventId,
    name: seed.name,
    price: seed.price,
    quantity: seed.quantity,
    sold: seed.sold ?? 0,
    reserved: seed.reserved ?? 0,
    salesStart: new Date(seed.salesStart),
    salesEnd: new Date(seed.salesEnd),
    maxPurchase: seed.maxPurchase,
    status: seed.status ?? TicketTypeStatus.ACTIVE,
  };
  if (existingByName) return prisma.ticketType.update({ where: { id: existingByName.id }, data });
  return prisma.ticketType.create({ data: { id: seed.id, ...data } });
}

async function ensureEvent(seed: EventSeed) {
  const event = await prisma.event.upsert({
    where: { slug: seed.slug },
    update: { name: seed.name, description: seed.description, longDescription: seed.longDescription, category: seed.category, startDate: new Date(seed.startDate), endDate: new Date(seed.endDate), venue: seed.venue, city: seed.city, status: seed.status, organizerId: seed.organizerId, createdById: seed.createdById, tags: seed.tags },
    create: { slug: seed.slug, name: seed.name, description: seed.description, longDescription: seed.longDescription, category: seed.category, startDate: new Date(seed.startDate), endDate: new Date(seed.endDate), venue: seed.venue, city: seed.city, status: seed.status, organizerId: seed.organizerId, createdById: seed.createdById, tags: seed.tags },
  });
  const ticketTypes = [];
  for (const ticketType of seed.ticketTypes) ticketTypes.push(await ensureTicketType(event.id, ticketType));
  return { ...event, ticketTypes };
}

async function ensureReservation(input: { id: string; userId: string; eventId: string; ticketTypeId: string; quantity: number; status: ReservationStatus; expiresAt: string }) {
  return prisma.reservation.upsert({ where: { id: input.id }, update: { userId: input.userId, eventId: input.eventId, ticketTypeId: input.ticketTypeId, quantity: input.quantity, status: input.status, expiresAt: new Date(input.expiresAt) }, create: { id: input.id, userId: input.userId, eventId: input.eventId, ticketTypeId: input.ticketTypeId, quantity: input.quantity, status: input.status, expiresAt: new Date(input.expiresAt) } });
}

async function ensureOrder(input: { id: string; reference: string; userId: string; eventId: string; reservationId: string; total: number; status: OrderStatus; paymentMethod: string; ticketTypeId: string; ticketName: string; quantity: number; price: number; paymentId: string; paymentStatus: PaymentStatus; paidAt?: string }) {
  const orderData = { reference: input.reference, userId: input.userId, eventId: input.eventId, reservationId: input.reservationId, total: input.total, status: input.status, paymentMethod: input.paymentMethod };
  const existing = await prisma.order.findUnique({ where: { id: input.id } });
  const order = existing ? await prisma.order.update({ where: { id: input.id }, data: orderData }) : await prisma.order.create({ data: { id: input.id, ...orderData } });
  await prisma.orderItem.deleteMany({ where: { orderId: order.id } });
  await prisma.orderItem.create({ data: { orderId: order.id, ticketTypeId: input.ticketTypeId, nameSnapshot: input.ticketName, price: input.price, quantity: input.quantity } });
  await prisma.payment.upsert({
    where: { orderId: order.id },
    update: { provider: "SEED", providerOrderId: `seed-${input.reference}`, status: input.paymentStatus, amount: input.total, method: input.paymentMethod, paidAt: input.paidAt ? new Date(input.paidAt) : null, rawResponse: { source: "prisma-seed", reference: input.reference }, lastEventKey: `seed:${input.reference}` },
    create: { id: input.paymentId, orderId: order.id, provider: "SEED", providerOrderId: `seed-${input.reference}`, status: input.paymentStatus, amount: input.total, method: input.paymentMethod, paidAt: input.paidAt ? new Date(input.paidAt) : null, rawResponse: { source: "prisma-seed", reference: input.reference }, lastEventKey: `seed:${input.reference}` },
  });
  return order;
}

async function ensureTicket(input: { id: string; code: string; orderId: string; eventId: string; ticketTypeId: string; holderName: string; status: TicketStatus; nonce: string }) {
  return prisma.ticket.upsert({ where: { code: input.code }, update: { orderId: input.orderId, eventId: input.eventId, ticketTypeId: input.ticketTypeId, holderName: input.holderName, status: input.status, qrNonce: input.nonce, qrSignature: signedTicket(input.code, input.eventId, input.nonce) }, create: { id: input.id, code: input.code, orderId: input.orderId, eventId: input.eventId, ticketTypeId: input.ticketTypeId, holderName: input.holderName, status: input.status, qrNonce: input.nonce, qrSignature: signedTicket(input.code, input.eventId, input.nonce) } });
}

async function ensureNotification(input: { id: string; userId: string; type: "PAYMENT_SUCCESS" | "TICKET_CREATED" | "EVENT_REMINDER"; title: string; description: string; readAt?: string | null }) {
  return prisma.notification.upsert({ where: { id: input.id }, update: { userId: input.userId, type: input.type, channel: "IN_APP", title: input.title, description: input.description, readAt: input.readAt ? new Date(input.readAt) : null }, create: { id: input.id, userId: input.userId, type: input.type, channel: "IN_APP", title: input.title, description: input.description, readAt: input.readAt ? new Date(input.readAt) : null } });
}

async function ensureTicketScan(input: { id: string; ticketId: string; staffUserId: string; result: string }) {
  return prisma.ticketScan.upsert({ where: { id: input.id }, update: { ticketId: input.ticketId, staffUserId: input.staffUserId, result: input.result }, create: { id: input.id, ticketId: input.ticketId, staffUserId: input.staffUserId, result: input.result } });
}

async function ensureRefund(input: { id: string; userId: string; orderId: string; amount: number; reason: string; status: RefundStatus }) {
  return prisma.refundRequest.upsert({ where: { id: input.id }, update: { userId: input.userId, orderId: input.orderId, amount: input.amount, reason: input.reason, status: input.status }, create: { id: input.id, userId: input.userId, orderId: input.orderId, amount: input.amount, reason: input.reason, status: input.status } });
}

async function main() {
  const passwordHash = await argon2.hash(password);
  const customer = await prisma.user.upsert({ where: { email: "dimas@example.com" }, update: { name: "Dimas Pratama", phone: "+62 812 3456 7890", role: UserRole.CUSTOMER, passwordHash }, create: { email: "dimas@example.com", name: "Dimas Pratama", passwordHash, role: UserRole.CUSTOMER, phone: "+62 812 3456 7890" } });
  const organizerUser = await prisma.user.upsert({ where: { email: "raka@soracollective.id" }, update: { name: "Raka Wijaya", role: UserRole.ORGANIZER, passwordHash }, create: { email: "raka@soracollective.id", name: "Raka Wijaya", passwordHash, role: UserRole.ORGANIZER } });
  const staff = await prisma.user.upsert({ where: { email: "staff@example.com" }, update: { name: "Sinta Staff", role: UserRole.STAFF, passwordHash }, create: { email: "staff@example.com", name: "Sinta Staff", passwordHash, role: UserRole.STAFF } });
  const admin = await prisma.user.upsert({ where: { email: "admin@example.com" }, update: { name: "Arif Admin", role: UserRole.ADMIN, passwordHash }, create: { email: "admin@example.com", name: "Arif Admin", passwordHash, role: UserRole.ADMIN } });
  const secondOrganizerUser = await prisma.user.upsert({ where: { email: "nara@ruangsenja.id" }, update: { name: "Nara Kusuma", role: UserRole.ORGANIZER, passwordHash }, create: { email: "nara@ruangsenja.id", name: "Nara Kusuma", passwordHash, role: UserRole.ORGANIZER } });
  const sora = await prisma.organizerProfile.upsert({ where: { userId: organizerUser.id }, update: { name: "Sora Collective", slug: "sora-collective", description: "Collective kreatif untuk musik dan ruang kota.", contactEmail: "hello@soracollective.id", status: "ACTIVE" }, create: { userId: organizerUser.id, name: "Sora Collective", slug: "sora-collective", description: "Collective kreatif untuk musik dan ruang kota.", contactEmail: "hello@soracollective.id" } });
  const ruangSenja = await prisma.organizerProfile.upsert({ where: { userId: secondOrganizerUser.id }, update: { name: "Ruang Senja", slug: "ruang-senja", description: "Program seni, desain, dan pertemuan kecil yang intim.", contactEmail: "halo@ruangsenja.id", status: "ACTIVE" }, create: { userId: secondOrganizerUser.id, name: "Ruang Senja", slug: "ruang-senja", description: "Program seni, desain, dan pertemuan kecil yang intim.", contactEmail: "halo@ruangsenja.id" } });

  const events = await Promise.all([
    ensureEvent({ slug: "sunset-sessions-vol-04", name: "Sunset Sessions Vol. 04", description: "Sore yang lebih hangat dengan musik pilihan.", longDescription: "Sunset Sessions kembali dengan line-up lintas genre, visual installation, dan ruang temu yang dirancang untuk menikmati akhir pekan tanpa terburu-buru.", category: "Music", startDate: "2026-10-17T09:00:00.000Z", endDate: "2026-10-17T15:30:00.000Z", venue: "Kawasan GBK, Senayan", city: "Jakarta", status: EventStatus.PUBLISHED, organizerId: sora.id, createdById: organizerUser.id, tags: ["Live Music", "Outdoor"], ticketTypes: [{ id: ids.ticketTypes.sunsetRegular, name: "Regular Pass", price: 175000, quantity: 1000, sold: 2, salesStart: "2026-08-01T00:00:00.000Z", salesEnd: "2026-10-17T15:30:00.000Z", maxPurchase: 6 }, { id: ids.ticketTypes.sunsetVip, name: "Sunset Lounge", price: 350000, quantity: 120, salesStart: "2026-08-01T00:00:00.000Z", salesEnd: "2026-10-17T15:30:00.000Z", maxPurchase: 4 }] }),
    ensureEvent({ slug: "night-market-atelier", name: "Night Market Atelier", description: "Pasar malam kecil untuk karya, rasa, dan suara baru.", longDescription: "Satu malam untuk menemukan keramik, print, street food, dan DJ set dari kreator lokal Bandung.", category: "Community", startDate: "2026-11-07T10:00:00.000Z", endDate: "2026-11-07T16:00:00.000Z", venue: "Gudang Selatan 22", city: "Bandung", status: EventStatus.PUBLISHED, organizerId: sora.id, createdById: organizerUser.id, tags: ["Local Makers", "Food", "Night Market"], ticketTypes: [{ id: ids.ticketTypes.nightMarketEarly, name: "Early Entry", price: 85000, quantity: 500, reserved: 2, salesStart: "2026-08-15T00:00:00.000Z", salesEnd: "2026-11-07T16:00:00.000Z", maxPurchase: 8 }, { id: ids.ticketTypes.nightMarketVip, name: "Maker Table Access", price: 225000, quantity: 80, salesStart: "2026-08-15T00:00:00.000Z", salesEnd: "2026-11-07T16:00:00.000Z", maxPurchase: 4 }] }),
    ensureEvent({ slug: "studio-future-design-sound", name: "Studio Future: Design & Sound", description: "Talks, listening room, dan ide-ide yang belum selesai.", longDescription: "Ruang satu hari untuk desainer dan musisi bertukar proses, menguji ide, dan mendengar karya dalam format yang lebih dekat.", category: "Workshop", startDate: "2026-12-05T02:00:00.000Z", endDate: "2026-12-05T10:00:00.000Z", venue: "M Bloc Space", city: "Jakarta", status: EventStatus.PUBLISHED, organizerId: ruangSenja.id, createdById: secondOrganizerUser.id, tags: ["Talks", "Design", "Listening Room"], ticketTypes: [{ id: ids.ticketTypes.studioGeneral, name: "General Admission", price: 125000, quantity: 250, salesStart: "2026-09-01T00:00:00.000Z", salesEnd: "2026-12-05T10:00:00.000Z", maxPurchase: 5 }, { id: ids.ticketTypes.studioPremium, name: "Studio Pass", price: 275000, quantity: 60, salesStart: "2026-09-01T00:00:00.000Z", salesEnd: "2026-12-05T10:00:00.000Z", maxPurchase: 3 }] }),
    ensureEvent({ slug: "bromo-dawn-weekender", name: "Bromo Dawn Weekender", description: "Perjalanan kecil untuk melihat pagi dari sisi yang berbeda.", longDescription: "Weekend escape dengan sunrise walk, campfire session, dan sarapan hangat setelah melihat matahari muncul di balik kaldera.", category: "Travel", startDate: "2026-11-21T22:00:00.000Z", endDate: "2026-11-22T09:00:00.000Z", venue: "Titik kumpul Malang Kota", city: "Malang", status: EventStatus.PUBLISHED, organizerId: ruangSenja.id, createdById: secondOrganizerUser.id, tags: ["Outdoor", "Travel", "Weekend"], ticketTypes: [{ id: ids.ticketTypes.bromoGeneral, name: "Trip Pass", price: 450000, quantity: 90, salesStart: "2026-08-20T00:00:00.000Z", salesEnd: "2026-11-21T22:00:00.000Z", maxPurchase: 4 }] }),
  ]);

  const sunset = events.find((event) => event.slug === "sunset-sessions-vol-04")!;
  const sunsetRegular = sunset.ticketTypes.find((ticket) => ticket.id === ids.ticketTypes.sunsetRegular) ?? sunset.ticketTypes.find((ticket) => ticket.name === "Regular Pass")!;
  const nightMarket = events.find((event) => event.slug === "night-market-atelier")!;
  const nightMarketEarly = nightMarket.ticketTypes.find((ticket) => ticket.id === ids.ticketTypes.nightMarketEarly)!;

  await ensureReservation({ id: ids.reservations.paid, userId: customer.id, eventId: sunset.id, ticketTypeId: sunsetRegular.id, quantity: 2, status: ReservationStatus.PAID, expiresAt: "2026-10-17T15:30:00.000Z" });
  await ensureReservation({ id: ids.reservations.awaiting, userId: customer.id, eventId: nightMarket.id, ticketTypeId: nightMarketEarly.id, quantity: 2, status: ReservationStatus.RESERVED, expiresAt: "2026-11-07T12:00:00.000Z" });
  await ensureReservation({ id: ids.reservations.failed, userId: customer.id, eventId: sunset.id, ticketTypeId: sunsetRegular.id, quantity: 1, status: ReservationStatus.CANCELLED, expiresAt: "2026-09-01T12:00:00.000Z" });

  const paidOrder = await ensureOrder({ id: ids.orders.paid, reference: "UREV-SEED-PAID-001", userId: customer.id, eventId: sunset.id, reservationId: ids.reservations.paid, total: 350000, status: OrderStatus.PAID, paymentMethod: "QRIS", ticketTypeId: sunsetRegular.id, ticketName: sunsetRegular.name, quantity: 2, price: 175000, paymentId: ids.payments.paid, paymentStatus: PaymentStatus.SUCCESS, paidAt: "2026-09-20T10:00:00.000Z" });
  await ensureOrder({ id: ids.orders.awaiting, reference: "UREV-SEED-PENDING-001", userId: customer.id, eventId: nightMarket.id, reservationId: ids.reservations.awaiting, total: 170000, status: OrderStatus.AWAITING_PAYMENT, paymentMethod: "GOPAY", ticketTypeId: nightMarketEarly.id, ticketName: nightMarketEarly.name, quantity: 2, price: 85000, paymentId: ids.payments.awaiting, paymentStatus: PaymentStatus.PENDING });
  await ensureOrder({ id: ids.orders.failed, reference: "UREV-SEED-FAILED-001", userId: customer.id, eventId: sunset.id, reservationId: ids.reservations.failed, total: 175000, status: OrderStatus.FAILED, paymentMethod: "QRIS", ticketTypeId: sunsetRegular.id, ticketName: sunsetRegular.name, quantity: 1, price: 175000, paymentId: ids.payments.failed, paymentStatus: PaymentStatus.FAILED });

  await ensureTicket({ id: ids.tickets.paidOne, code: "URV-SEED-PAID01", orderId: paidOrder.id, eventId: sunset.id, ticketTypeId: sunsetRegular.id, holderName: customer.name, status: TicketStatus.UNUSED, nonce: "seed-ticket-nonce-01" });
  const usedTicket = await ensureTicket({ id: ids.tickets.paidTwo, code: "URV-SEED-PAID02", orderId: paidOrder.id, eventId: sunset.id, ticketTypeId: sunsetRegular.id, holderName: customer.name, status: TicketStatus.USED, nonce: "seed-ticket-nonce-02" });
  await ensureTicketScan({ id: ids.ticketScans.paidTwo, ticketId: usedTicket.id, staffUserId: staff.id, result: "VALID" });
  await ensureRefund({ id: ids.refunds.paid, userId: customer.id, orderId: paidOrder.id, amount: 175000, reason: "Satu peserta tidak jadi hadir.", status: RefundStatus.PENDING });

  await ensureNotification({ id: ids.notifications.welcome, userId: customer.id, type: "EVENT_REMINDER", title: "Welcome to urevent", description: "Your next good event starts here." });
  await ensureNotification({ id: ids.notifications.paid, userId: customer.id, type: "PAYMENT_SUCCESS", title: "Payment successful", description: "Order UREV-SEED-PAID-001 is confirmed." });
  await ensureNotification({ id: ids.notifications.ticket, userId: customer.id, type: "TICKET_CREATED", title: "Your ticket is ready", description: "Your Sunset Sessions ticket is now available." });
  await ensureNotification({ id: ids.notifications.reminder, userId: customer.id, type: "EVENT_REMINDER", title: "Sunset Sessions is coming up", description: "Remember to bring your e-ticket for the event.", readAt: null });

  await prisma.auditLog.upsert({ where: { id: ids.auditLogs.eventPublished }, update: { actorUserId: organizerUser.id, action: "EVENT_PUBLISHED", entity: "Event", entityId: sunset.id, metadata: { source: "prisma-seed" }, status: "SUCCESS" }, create: { id: ids.auditLogs.eventPublished, actorUserId: organizerUser.id, action: "EVENT_PUBLISHED", entity: "Event", entityId: sunset.id, metadata: { source: "prisma-seed" }, status: "SUCCESS" } });
  await prisma.auditLog.upsert({ where: { id: ids.auditLogs.paymentCaptured }, update: { actorUserId: admin.id, action: "PAYMENT_CAPTURED", entity: "Order", entityId: paidOrder.id, metadata: { source: "prisma-seed", reference: paidOrder.reference }, status: "SUCCESS" }, create: { id: ids.auditLogs.paymentCaptured, actorUserId: admin.id, action: "PAYMENT_CAPTURED", entity: "Order", entityId: paidOrder.id, metadata: { source: "prisma-seed", reference: paidOrder.reference }, status: "SUCCESS" } });
  await prisma.auditLog.upsert({ where: { id: ids.auditLogs.moderation }, update: { actorUserId: admin.id, action: "EVENT_MODERATION_REVIEWED", entity: "Event", entityId: nightMarket.id, metadata: { source: "prisma-seed", decision: "PUBLISHED" }, status: "SUCCESS" }, create: { id: ids.auditLogs.moderation, actorUserId: admin.id, action: "EVENT_MODERATION_REVIEWED", entity: "Event", entityId: nightMarket.id, metadata: { source: "prisma-seed", decision: "PUBLISHED" }, status: "SUCCESS" } });

  console.log("Seeded 4 events, 7 ticket types, 3 orders, 3 reservations, 2 tickets, 1 scan, 1 refund, notifications, audit logs, and demo users.");
  console.log(`Customer: dimas@example.com / ${password}`);
  console.log(`Organizer: raka@soracollective.id / ${password}`);
  console.log(`Staff: staff@example.com / ${password} (check-in code: URV-SEED-PAID01)`);
  console.log(`Admin: admin@example.com / ${password}`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
