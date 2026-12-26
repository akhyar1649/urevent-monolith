import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { CacheService } from "../cache/cache.service";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import type { CreateEventDto } from "./dto/create-event.dto";
import type { CreateTicketTypeDto, UpdateTicketTypeDto } from "./dto/ticket-type.dto";
import type { ListEventsDto } from "./dto/list-events.dto";
import type { UpdateEventDto } from "./dto/update-event.dto";

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService, private readonly cache: CacheService) {}

  private serialize(event: Prisma.EventGetPayload<{ include: { organizer: true; ticketTypes: true } }>) {
    return { ...event, banner: event.bannerKey, organizerName: event.organizer.name, attendees: 0, tags: Array.isArray(event.tags) ? event.tags : [], tickets: event.ticketTypes.map((ticket) => ({ ...ticket, price: Number(ticket.price), available: ticket.quantity - ticket.sold - ticket.reserved })) };
  }

  async list(query: ListEventsDto) {
    const where: Prisma.EventWhereInput = { status: { in: ["PUBLISHED", "ONGOING"] }, ...(query.category ? { category: query.category } : {}), ...(query.city ? { city: { contains: query.city, mode: "insensitive" } } : {}), ...(query.from || query.to ? { startDate: { ...(query.from ? { gte: new Date(query.from) } : {}), ...(query.to ? { lte: new Date(query.to) } : {}) } } : {}), ...(query.q ? { OR: [{ name: { contains: query.q, mode: "insensitive" } }, { description: { contains: query.q, mode: "insensitive" } }, { venue: { contains: query.q, mode: "insensitive" } }, { city: { contains: query.q, mode: "insensitive" } }, { organizer: { name: { contains: query.q, mode: "insensitive" } } }] } : {}), ...(query.minPrice !== undefined || query.maxPrice !== undefined ? { ticketTypes: { some: { price: { ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}), ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}) } } } } : {}) };
    const cacheKey = `event:list:${JSON.stringify(query)}`;
    const cached = await this.cache.get<{ data: unknown[]; meta: unknown }>(cacheKey);
    if (cached) return cached;
    const skip = (query.page - 1) * query.pageSize;
    const [items, total] = await this.prisma.$transaction([this.prisma.event.findMany({ where, include: { organizer: true, ticketTypes: true }, orderBy: { startDate: "asc" }, skip, take: query.pageSize }), this.prisma.event.count({ where })]);
    const response = { data: items.map((item) => this.serialize(item)), meta: { page: query.page, pageSize: query.pageSize, total, totalPages: Math.ceil(total / query.pageSize) } };
    await this.cache.set(cacheKey, response, 300);
    return response;
  }

  async getBySlug(slug: string) {
    const cached = await this.cache.get<ReturnType<EventsService["serialize"]>>(`event:slug:${slug}`);
    if (cached) return cached;
    const event = await this.prisma.event.findFirst({ where: { slug, status: { in: ["PUBLISHED", "ONGOING"] } }, include: { organizer: true, ticketTypes: true } });
    if (!event) throw new NotFoundException("Event not found");
    const response = this.serialize(event);
    await this.cache.set(`event:slug:${slug}`, response, 300);
    return response;
  }

  private async organizerFor(user: AuthenticatedUser) {
    if (user.role === UserRole.ADMIN) return this.prisma.organizerProfile.findFirst();
    const organizer = await this.prisma.organizerProfile.findUnique({ where: { userId: user.id } });
    if (!organizer) throw new ForbiddenException("Organizer profile is required");
    if (organizer.status === "SUSPENDED") throw new ForbiddenException("Organizer is suspended");
    return organizer;
  }

  async listOwned(user: AuthenticatedUser) {
    const organizer = await this.organizerFor(user);
    if (!organizer) return { data: [], meta: { total: 0 } };
    const events = await this.prisma.event.findMany({ where: { organizerId: organizer.id }, include: { organizer: true, ticketTypes: true }, orderBy: { createdAt: "desc" } });
    return { data: events.map((event) => this.serialize(event)), meta: { total: events.length } };
  }

  async create(user: AuthenticatedUser, dto: CreateEventDto) {
    const organizer = await this.organizerFor(user);
    if (!organizer) throw new ForbiddenException();
    const existing = await this.prisma.event.findUnique({ where: { slug: dto.slug } });
    if (existing) throw new ConflictException("Event slug is already in use");
    const event = await this.prisma.event.create({ data: { name: dto.name, slug: dto.slug, description: dto.description, longDescription: dto.longDescription ?? "", category: dto.category, bannerKey: dto.bannerKey, startDate: new Date(dto.startDate), endDate: new Date(dto.endDate), venue: dto.venue, city: dto.city, organizerId: organizer.id, createdById: user.id, tags: dto.tags ?? [], ticketTypes: dto.ticketTypes ? { create: dto.ticketTypes.map((ticket) => ({ name: ticket.name, price: ticket.price, quantity: ticket.quantity, salesStart: new Date(ticket.salesStart), salesEnd: new Date(ticket.salesEnd), maxPurchase: ticket.maxPurchase, status: ticket.status ?? "ACTIVE" })) } : undefined }, include: { organizer: true, ticketTypes: true } });
    await this.cache.delByPrefix("event:list:");
    return this.serialize(event);
  }

  private async assertOwner(user: AuthenticatedUser, eventId: string) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId }, include: { organizer: true, ticketTypes: true } });
    if (!event) throw new NotFoundException("Event not found");
    if (user.role !== UserRole.ADMIN && event.organizer.userId !== user.id) throw new ForbiddenException("You do not own this event");
    return event;
  }

  async update(user: AuthenticatedUser, eventId: string, dto: UpdateEventDto) {
    const current = await this.assertOwner(user, eventId);
    const event = await this.prisma.event.update({ where: { id: eventId }, data: { ...dto, ...(dto.startDate ? { startDate: new Date(dto.startDate) } : {}), ...(dto.endDate ? { endDate: new Date(dto.endDate) } : {}) }, include: { organizer: true, ticketTypes: true } });
    await this.cache.del(`event:slug:${current.slug}`);
    await this.cache.del(`event:slug:${event.slug}`);
    await this.cache.delByPrefix("event:list:");
    return this.serialize(event);
  }

  async publish(user: AuthenticatedUser, eventId: string) { const current = await this.assertOwner(user, eventId); if (!current.ticketTypes.length) throw new ConflictException("At least one ticket type is required before publishing"); const event = await this.prisma.event.update({ where: { id: eventId }, data: { status: "PUBLISHED" }, include: { organizer: true, ticketTypes: true } }); await this.cache.del(`event:slug:${event.slug}`); await this.cache.delByPrefix("event:list:"); return this.serialize(event); }

  async addTicketType(user: AuthenticatedUser, eventId: string, dto: CreateTicketTypeDto) { const event = await this.assertOwner(user, eventId); const ticket = await this.prisma.ticketType.create({ data: { eventId, name: dto.name, price: dto.price, quantity: dto.quantity, salesStart: new Date(dto.salesStart), salesEnd: new Date(dto.salesEnd), maxPurchase: dto.maxPurchase, status: dto.status ?? "ACTIVE" } }); await this.cache.del(`event:slug:${event.slug}`); await this.cache.delByPrefix("event:list:"); return ticket; }

  async updateTicketType(user: AuthenticatedUser, eventId: string, ticketTypeId: string, dto: UpdateTicketTypeDto) {
    const event = await this.assertOwner(user, eventId);
    const current = await this.prisma.ticketType.findFirst({ where: { id: ticketTypeId, eventId } });
    if (!current) throw new NotFoundException("Ticket type not found");
    if (dto.quantity !== undefined && dto.quantity < current.sold + current.reserved) throw new ConflictException("Quantity cannot be lower than sold and reserved tickets");
    const ticket = await this.prisma.ticketType.update({ where: { id: ticketTypeId }, data: { ...dto, ...(dto.salesStart ? { salesStart: new Date(dto.salesStart) } : {}), ...(dto.salesEnd ? { salesEnd: new Date(dto.salesEnd) } : {}) } });
    await this.cache.del(`event:slug:${event.slug}`);
    await this.cache.delByPrefix("event:list:");
    return ticket;
  }
}
