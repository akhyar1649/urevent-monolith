import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { ReservationsService } from "../reservations/reservations.service";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import type { CreateOrderDto } from "./dto/create-order.dto";
import { randomBytes } from "node:crypto";

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService, private readonly reservations: ReservationsService) {}

  private serialize(order: Prisma.OrderGetPayload<{ include: { event: true; items: true; payment: true; tickets: { include: { ticketType: true } }; user: { select: { name: true; email: true } } } }>) { return { ...order, total: Number(order.total), customerName: order.user.name, customerEmail: order.user.email, items: order.items.map((item) => ({ ...item, name: item.nameSnapshot, price: Number(item.price) })), tickets: order.tickets.map((ticket) => ({ ...ticket, ticketTypeName: ticket.ticketType.name })), payment: order.payment ? { ...order.payment, amount: Number(order.payment.amount) } : null }; }

  async create(user: AuthenticatedUser, dto: CreateOrderDto) {
    await this.reservations.releaseExpired();
    const reservation = await this.prisma.reservation.findFirst({ where: { id: dto.reservationId, userId: user.id }, include: { ticketType: true, event: true } });
    if (!reservation) throw new NotFoundException("Reservation not found");
    if (reservation.status !== "RESERVED" || reservation.expiresAt < new Date()) throw new ConflictException("Reservation has expired");
    const total = new Prisma.Decimal(reservation.ticketType.price).mul(reservation.quantity);
    const reference = `UREV-${new Date().toISOString().slice(2, 10).replaceAll("-", "")}-${randomBytes(3).toString("hex").toUpperCase()}`;
    const order = await this.prisma.$transaction(async (tx) => tx.order.create({ data: { reference, userId: user.id, eventId: reservation.eventId, reservationId: reservation.id, total, status: "AWAITING_PAYMENT", paymentMethod: dto.paymentMethod, items: { create: { ticketTypeId: reservation.ticketTypeId, nameSnapshot: reservation.ticketType.name, price: reservation.ticketType.price, quantity: reservation.quantity } }, payment: { create: { amount: total, method: dto.paymentMethod, status: "PENDING" } } }, include: { event: true, items: true, payment: true, tickets: { include: { ticketType: true } }, user: { select: { name: true, email: true } } } }));
    return this.serialize(order);
  }

  async listForUser(user: AuthenticatedUser) { const orders = await this.prisma.order.findMany({ where: { userId: user.id }, include: { event: true, items: true, payment: true, tickets: { include: { ticketType: true } }, user: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" } }); return orders.map((order) => this.serialize(order)); }
  async listForOrganizer(user: AuthenticatedUser) { const where = user.role === UserRole.ADMIN ? {} : { event: { organizer: { userId: user.id } } }; const orders = await this.prisma.order.findMany({ where, include: { event: true, items: true, payment: true, tickets: { include: { ticketType: true } }, user: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" } }); return orders.map((order) => this.serialize(order)); }
  async getForUser(user: AuthenticatedUser, id: string) { const order = await this.prisma.order.findUnique({ where: { id }, include: { event: true, items: true, payment: true, tickets: { include: { ticketType: true } }, user: { select: { name: true, email: true } } } }); if (!order) throw new NotFoundException("Order not found"); if (order.userId !== user.id && user.role !== "ADMIN") throw new ForbiddenException(); return this.serialize(order); }
}
