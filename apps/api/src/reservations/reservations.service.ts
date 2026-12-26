import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import type { CreateReservationDto } from "./dto/create-reservation.dto";

@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  async releaseExpired() {
    const expired = await this.prisma.reservation.findMany({ where: { status: "RESERVED", expiresAt: { lt: new Date() } }, select: { id: true, ticketTypeId: true, quantity: true } });
    if (!expired.length) return 0;
    await this.prisma.$transaction(async (tx) => {
      for (const reservation of expired) {
        const changed = await tx.reservation.updateMany({ where: { id: reservation.id, status: "RESERVED" }, data: { status: "EXPIRED" } });
        if (changed.count) await tx.ticketType.update({ where: { id: reservation.ticketTypeId }, data: { reserved: { decrement: reservation.quantity } } });
      }
    });
    return expired.length;
  }

  async create(user: AuthenticatedUser, dto: CreateReservationDto) {
    await this.releaseExpired();
    const ticket = await this.prisma.ticketType.findUnique({ where: { id: dto.ticketTypeId }, include: { event: true } });
    if (!ticket) throw new NotFoundException("Ticket type not found");
    const now = new Date();
    if (ticket.event.status !== "PUBLISHED" && ticket.event.status !== "ONGOING") throw new ConflictException("Event is not available");
    if (ticket.status !== "ACTIVE" || now < ticket.salesStart || now > ticket.salesEnd) throw new ConflictException("Ticket sales are not active");
    if (dto.quantity > ticket.maxPurchase) throw new ConflictException(`Maximum ${ticket.maxPurchase} tickets per order`);
    const expiresAt = new Date(Date.now() + 600000);
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.$executeRaw(Prisma.sql`UPDATE "TicketType" SET "reserved" = "reserved" + ${dto.quantity}, "updatedAt" = NOW() WHERE "id" = ${dto.ticketTypeId}::uuid AND "status" = 'ACTIVE' AND "salesStart" <= NOW() AND "salesEnd" >= NOW() AND "quantity" - "sold" - "reserved" >= ${dto.quantity}`);
      if (updated !== 1) throw new ConflictException("Not enough tickets available");
      return tx.reservation.create({ data: { userId: user.id, eventId: ticket.eventId, ticketTypeId: dto.ticketTypeId, quantity: dto.quantity, expiresAt }, include: { event: true, ticketType: true } });
    });
  }

  async cancel(user: AuthenticatedUser, id: string) {
    const reservation = await this.prisma.reservation.findUnique({ where: { id } });
    if (!reservation) throw new NotFoundException("Reservation not found");
    if (reservation.userId !== user.id) throw new ForbiddenException();
    if (reservation.status !== "RESERVED") return reservation;
    return this.prisma.$transaction(async (tx) => { await tx.reservation.update({ where: { id }, data: { status: "CANCELLED" } }); await tx.ticketType.update({ where: { id: reservation.ticketTypeId }, data: { reserved: { decrement: reservation.quantity } } }); return { ...reservation, status: "CANCELLED" as const }; });
  }

  async getForUser(user: AuthenticatedUser, id: string) { const reservation = await this.prisma.reservation.findFirst({ where: { id, userId: user.id }, include: { event: true, ticketType: true } }); if (!reservation) throw new NotFoundException("Reservation not found"); return reservation; }
}
