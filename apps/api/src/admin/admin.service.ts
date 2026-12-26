import { Injectable, NotFoundException } from "@nestjs/common";
import { EventStatus, OrganizerStatus, Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../common/types/authenticated-request";

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}
  users() { return this.prisma.user.findMany({ select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true }, orderBy: { createdAt: "desc" } }); }
  organizers() { return this.prisma.organizerProfile.findMany({ include: { user: { select: { email: true } }, _count: { select: { events: true } } }, orderBy: { createdAt: "desc" } }); }
  events() { return this.prisma.event.findMany({ include: { organizer: true, _count: { select: { orders: true, tickets: true } } }, orderBy: { createdAt: "desc" } }); }
  transactions() { return this.prisma.order.findMany({ include: { user: { select: { name: true, email: true } }, event: { select: { name: true } }, payment: true }, orderBy: { createdAt: "desc" } }); }
  refunds() { return this.prisma.refundRequest.findMany({ include: { user: { select: { name: true, email: true } }, order: { select: { reference: true, total: true } } }, orderBy: { createdAt: "desc" } }); }
  auditLogs() { return this.prisma.auditLog.findMany({ include: { actor: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 200 }); }
  async setEventStatus(actor: AuthenticatedUser, id: string, status: EventStatus) { const event = await this.prisma.event.findUnique({ where: { id } }); if (!event) throw new NotFoundException("Event not found"); const updated = await this.prisma.event.update({ where: { id }, data: { status } }); await this.prisma.auditLog.create({ data: { actorUserId: actor.id, action: "EVENT_STATUS_UPDATED", entity: "Event", entityId: id, metadata: { from: event.status, to: status } as Prisma.InputJsonValue } }); return updated; }
  async setOrganizerStatus(actor: AuthenticatedUser, id: string, status: OrganizerStatus) { const organizer = await this.prisma.organizerProfile.findUnique({ where: { id } }); if (!organizer) throw new NotFoundException("Organizer not found"); const updated = await this.prisma.organizerProfile.update({ where: { id }, data: { status } }); await this.prisma.auditLog.create({ data: { actorUserId: actor.id, action: "ORGANIZER_STATUS_UPDATED", entity: "OrganizerProfile", entityId: id, metadata: { from: organizer.status, to: status } as Prisma.InputJsonValue, status: status === "SUSPENDED" ? "WARNING" : "SUCCESS" } }); return updated; }
}
