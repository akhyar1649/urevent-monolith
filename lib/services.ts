import { apiRequest, jsonBody } from "./api-client";
import type { AuditLog, Event, EventStatus, Notification, Order, Organizer, Payment, Reservation, Ticket, TicketType } from "./types";

export const FALLBACK_BANNER = "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1600&q=85";

type ApiEvent = Record<string, unknown> & { ticketTypes?: Array<Record<string, unknown>>; tickets?: Array<Record<string, unknown>> };

function numberValue(value: unknown) {
  const result = Number(value);
  return Number.isFinite(result) ? result : 0;
}

function assetUrl(value: unknown) {
  if (typeof value !== "string" || !value) return FALLBACK_BANNER;
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  const base = process.env.NEXT_PUBLIC_ASSET_BASE_URL?.replace(/\/$/, "");
  return base ? `${base}/${value.replace(/^\//, "")}` : FALLBACK_BANNER;
}

export function normalizeTicketType(raw: Record<string, unknown>, eventId: string): TicketType {
  const quantity = numberValue(raw.quantity);
  const sold = numberValue(raw.sold);
  const reserved = numberValue(raw.reserved);
  return { id: String(raw.id), eventId, name: String(raw.name ?? "Ticket"), price: numberValue(raw.price), quantity, sold, reserved, available: raw.available === undefined ? quantity - sold - reserved : numberValue(raw.available), salesStart: String(raw.salesStart ?? ""), salesEnd: String(raw.salesEnd ?? ""), maxPurchase: numberValue(raw.maxPurchase), status: raw.status === "INACTIVE" ? "INACTIVE" : "ACTIVE" };
}

export function normalizeEvent(raw: ApiEvent): Event {
  const eventId = String(raw.id);
  const organizer = raw.organizer as Record<string, unknown> | undefined;
  const rawTickets = (raw.tickets ?? raw.ticketTypes ?? []) as Array<Record<string, unknown>>;
  return { id: eventId, slug: String(raw.slug ?? eventId), name: String(raw.name ?? "Untitled event"), category: String(raw.category ?? "Community"), description: String(raw.description ?? ""), longDescription: String(raw.longDescription ?? raw.description ?? ""), banner: assetUrl(raw.banner ?? raw.bannerKey), startDate: String(raw.startDate ?? ""), endDate: String(raw.endDate ?? ""), venue: String(raw.venue ?? "Venue to be announced"), city: String(raw.city ?? ""), organizerId: String(raw.organizerId ?? ""), organizerName: String(raw.organizerName ?? organizer?.name ?? "Organizer"), status: (raw.status as EventStatus) ?? "DRAFT", attendees: numberValue(raw.attendees), tickets: rawTickets.map((ticket) => normalizeTicketType(ticket, eventId)), tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [] };
}

function normalizeTicket(raw: Record<string, unknown>): Ticket {
  const event = raw.event as Record<string, unknown> | undefined;
  const ticketType = raw.ticketType as Record<string, unknown> | undefined;
  return { id: String(raw.id), code: String(raw.code ?? ""), orderId: String(raw.orderId ?? ""), eventId: String(raw.eventId ?? event?.id ?? ""), eventName: String(raw.eventName ?? event?.name ?? "Event"), ticketType: String(raw.ticketTypeName ?? ticketType?.name ?? "General Admission"), holderName: String(raw.holderName ?? ""), status: raw.status === "USED" ? "USED" : "UNUSED", issuedAt: String(raw.issuedAt ?? ""), checkedInAt: typeof raw.checkedInAt === "string" ? raw.checkedInAt : undefined };
}

function normalizePayment(raw: Record<string, unknown>): Payment {
  return { id: String(raw.id), orderId: String(raw.orderId), status: (raw.status as Payment["status"]) ?? "PENDING", method: String(raw.method ?? ""), paidAt: typeof raw.paidAt === "string" ? raw.paidAt : undefined };
}

function normalizeOrder(raw: Record<string, unknown>): Order {
  const event = raw.event as Record<string, unknown> | undefined;
  const user = raw.user as Record<string, unknown> | undefined;
  const items = Array.isArray(raw.items) ? raw.items as Array<Record<string, unknown>> : [];
  return { id: String(raw.id), reference: String(raw.reference ?? ""), eventId: String(raw.eventId ?? event?.id ?? ""), eventName: String(raw.eventName ?? event?.name ?? "Event"), eventDate: String(raw.eventDate ?? event?.startDate ?? ""), eventVenue: String(raw.eventVenue ?? event?.venue ?? ""), customerName: String(raw.customerName ?? user?.name ?? ""), customerEmail: String(raw.customerEmail ?? user?.email ?? ""), items: items.map((item) => ({ ticketTypeId: String(item.ticketTypeId), name: String(item.name ?? item.nameSnapshot ?? "Ticket"), quantity: numberValue(item.quantity), price: numberValue(item.price ?? item.priceSnapshot) })), total: numberValue(raw.total), status: (raw.status as Order["status"]) ?? "PENDING", paymentMethod: String(raw.paymentMethod ?? "-"), createdAt: String(raw.createdAt ?? ""), tickets: Array.isArray(raw.tickets) ? raw.tickets.map((ticket) => normalizeTicket(ticket as Record<string, unknown>)) : undefined, payment: raw.payment ? normalizePayment(raw.payment as Record<string, unknown>) : undefined };
}

export interface EventListResponse { data: Event[]; meta: { page: number; pageSize: number; total: number; totalPages: number }; }
export interface EventListParams { q?: string; category?: string; city?: string; from?: string; to?: string; minPrice?: number; maxPrice?: number; page?: number; pageSize?: number; }

function queryString(params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => { if (value !== undefined && value !== "") query.set(key, String(value)); });
  const value = query.toString();
  return value ? `?${value}` : "";
}

export const eventService = {
  async list(params: EventListParams = {}): Promise<EventListResponse> { const response = await apiRequest<{ data: ApiEvent[]; meta: EventListResponse["meta"] }>(`/events${queryString({ page: 1, pageSize: 20, ...params })}`, { redirectOnUnauthorized: false }); return { data: response.data.map(normalizeEvent), meta: response.meta }; },
  async getBySlug(slug: string) { return normalizeEvent(await apiRequest<ApiEvent>(`/events/${encodeURIComponent(slug)}`, { redirectOnUnauthorized: false })); },
  async listOwned() { const response = await apiRequest<{ data: ApiEvent[] }>("/organizer/events"); return response.data.map(normalizeEvent); },
  async create(payload: unknown) { return normalizeEvent(await apiRequest<ApiEvent>("/organizer/events", { method: "POST", body: jsonBody(payload) })); },
  async update(id: string, payload: unknown) { return normalizeEvent(await apiRequest<ApiEvent>(`/organizer/events/${id}`, { method: "PATCH", body: jsonBody(payload) })); },
  async publish(id: string) { return normalizeEvent(await apiRequest<ApiEvent>(`/organizer/events/${id}/publish`, { method: "POST" })); },
  async addTicketType(eventId: string, payload: unknown) { return normalizeTicketType(await apiRequest<Record<string, unknown>>(`/events/${eventId}/ticket-types`, { method: "POST", body: jsonBody(payload) }), eventId); },
  async updateTicketType(eventId: string, ticketTypeId: string, payload: unknown) { return normalizeTicketType(await apiRequest<Record<string, unknown>>(`/events/${eventId}/ticket-types/${ticketTypeId}`, { method: "PATCH", body: jsonBody(payload) }), eventId); },
};

export const organizerService = {
  async getBySlug(slug: string) { const raw = await apiRequest<Record<string, unknown> & { events?: ApiEvent[] }>(`/organizers/${encodeURIComponent(slug)}`, { redirectOnUnauthorized: false }); return { ...raw, logo: assetUrl(raw.logoKey), events: (raw.events ?? []).map(normalizeEvent) } as Organizer & { events: Event[] }; },
  async getCurrent() { return apiRequest<Record<string, unknown>>("/organizer/profile"); },
};

export const reservationService = {
  create: async (ticketTypeId: string, quantity: number) => apiRequest<Reservation>("/reservations", { method: "POST", body: jsonBody({ ticketTypeId, quantity }) }),
  get: async (id: string) => apiRequest<Reservation>(`/reservations/${id}`),
  cancel: async (id: string) => apiRequest<Reservation>(`/reservations/${id}`, { method: "DELETE" }),
};

export const orderService = {
  async list() { return (await apiRequest<Record<string, unknown>[]>("/me/orders")).map(normalizeOrder); },
  async getById(id: string) { return normalizeOrder(await apiRequest<Record<string, unknown>>(`/orders/${id}`)); },
  async create(reservationId: string, paymentMethod: string) { return normalizeOrder(await apiRequest<Record<string, unknown>>("/orders", { method: "POST", body: jsonBody({ reservationId, paymentMethod }) })); },
  async listForOrganizer() { return (await apiRequest<Record<string, unknown>[]>("/organizer/orders")).map(normalizeOrder); },
};

export const paymentService = { createSnap: async (orderId: string) => apiRequest<{ orderId: string; reference: string; snapToken: string; redirectUrl?: string; clientKey: string | null; amount: number; mode: "mock" | "midtrans" }>(`/payments/${orderId}`, { method: "POST" }) };

export const ticketService = {
  async getById(id: string) { return normalizeTicket(await apiRequest<Record<string, unknown>>(`/tickets/${id}`)); },
  async checkIn(code: string, eventId?: string, signature?: string) { const raw = await apiRequest<{ status: "VALID" | "ALREADY_USED" | "INVALID" | "WRONG_EVENT" | "EXPIRED"; ticket?: Record<string, unknown> }>(`/tickets/${encodeURIComponent(code)}/check-in`, { method: "POST", body: jsonBody({ eventId, signature }) }); return { status: raw.status, ticket: raw.ticket ? normalizeTicket({ ...raw.ticket, code }) : undefined }; },
};

export const analyticsService = { getOrganizerOverview: async () => apiRequest<{ grossRevenue: number; ticketsSold: number; remainingInventory: number; orders: number; paidOrders: number; checkIns: number }>("/organizer/analytics") };

export const notificationService = {
  async list() { const rows = await apiRequest<Array<Record<string, unknown>>>("/notifications"); return rows.map((row) => ({ id: String(row.id), title: String(row.title), description: String(row.description), type: String(row.type) as Notification["type"], read: Boolean(row.readAt), createdAt: String(row.createdAt) })); },
  async markRead(id: string) { return apiRequest(`/notifications/${id}/read`, { method: "PATCH" }); },
  async markAllRead() { return apiRequest<{ updated: number }>("/notifications/read-all", { method: "POST" }); },
};

export const profileService = { get: async () => apiRequest<Record<string, unknown>>("/me/profile"), update: async (payload: unknown) => apiRequest<Record<string, unknown>>("/me/profile", { method: "PATCH", body: jsonBody(payload) }) };

export const uploadService = {
  async upload(file: File, folder: "events" | "organizers" | "avatars" | "tickets") { const presigned = await apiRequest<{ key: string; uploadUrl: string | null; publicUrl: string | null }>("/uploads/presign", { method: "POST", body: jsonBody({ folder, mimeType: file.type, size: file.size }) }); if (presigned.uploadUrl) { const upload = await fetch(presigned.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file }); if (!upload.ok) throw new Error("Upload failed"); } return presigned; },
};

export const adminService = {
  users: async () => apiRequest<Record<string, unknown>[]>("/admin/users"),
  organizers: async () => apiRequest<Record<string, unknown>[]>("/admin/organizers"),
  events: async () => (await apiRequest<Record<string, unknown>[]>("/admin/events")).map(normalizeEvent),
  transactions: async () => (await apiRequest<Record<string, unknown>[]>("/admin/transactions")).map(normalizeOrder),
  refunds: async () => apiRequest<Record<string, unknown>[]>("/admin/refunds"),
  auditLogs: async () => apiRequest<AuditLog[]>("/admin/audit-logs"),
  setEventStatus: async (id: string, status: EventStatus) => apiRequest(`/admin/events/${id}/status`, { method: "PATCH", body: jsonBody({ status }) }),
  setOrganizerStatus: async (id: string, status: "ACTIVE" | "SUSPENDED") => apiRequest(`/admin/organizers/${id}/status`, { method: "PATCH", body: jsonBody({ status }) }),
};

export const healthService = { ready: async () => apiRequest<{ status: string; dependencies: { database: string; redis: string } }>("/health/ready", { redirectOnUnauthorized: false }) };
