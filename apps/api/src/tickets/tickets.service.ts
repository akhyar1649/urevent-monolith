import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, timingSafeEqual } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import type { CheckInDto } from "./dto/check-in.dto";

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) {}

  async get(user: AuthenticatedUser, id: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id }, include: { event: true, ticketType: true, order: true } });
    if (!ticket) throw new NotFoundException("Ticket not found");
    if (ticket.order.userId !== user.id && !["ADMIN", "ORGANIZER", "STAFF"].includes(user.role)) throw new ForbiddenException();
    return { ...ticket, order: undefined };
  }

  private validSignature(ticket: { code: string; eventId: string; qrNonce: string; qrSignature: string }, provided?: string) {
    if (!provided) return false;
    const secret = this.config.get<string>("TICKET_SIGNING_SECRET", this.config.getOrThrow<string>("JWT_ACCESS_SECRET"));
    const expected = createHmac("sha256", secret).update(`${ticket.code}:${ticket.eventId}:${ticket.qrNonce}`).digest("hex");
    return expected.length === provided.length && timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
  }

  async checkIn(user: AuthenticatedUser, code: string, dto: CheckInDto) {
    const ticket = await this.prisma.ticket.findUnique({ where: { code: code.trim().toUpperCase() }, include: { event: true, ticketType: true } });
    if (!ticket) return { status: "INVALID" as const };
    if (dto.eventId && dto.eventId !== ticket.eventId) return { status: "WRONG_EVENT" as const, ticket: { id: ticket.id, eventName: ticket.event.name } };
    if (ticket.event.endDate < new Date()) return { status: "EXPIRED" as const, ticket: { id: ticket.id, eventName: ticket.event.name } };
    if (!this.validSignature(ticket, dto.signature)) return { status: "INVALID" as const };
    if (ticket.status === "USED") return { status: "ALREADY_USED" as const, ticket: { id: ticket.id, holderName: ticket.holderName, eventName: ticket.event.name } };
    const changed = await this.prisma.ticket.updateMany({ where: { id: ticket.id, status: "UNUSED" }, data: { status: "USED" } });
    if (changed.count !== 1) return { status: "ALREADY_USED" as const, ticket: { id: ticket.id, holderName: ticket.holderName, eventName: ticket.event.name } };
    await this.prisma.ticketScan.create({ data: { ticketId: ticket.id, staffUserId: user.id, result: "VALID" } });
    return { status: "VALID" as const, ticket: { id: ticket.id, holderName: ticket.holderName, ticketType: ticket.ticketType.name, eventName: ticket.event.name, checkedInAt: new Date().toISOString() } };
  }
}
