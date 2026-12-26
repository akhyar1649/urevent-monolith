import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../common/types/authenticated-request";

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}
  list(user: AuthenticatedUser) { return this.prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 }); }
  async read(user: AuthenticatedUser, id: string) { const notification = await this.prisma.notification.findUnique({ where: { id } }); if (!notification) throw new NotFoundException("Notification not found"); if (notification.userId !== user.id) throw new ForbiddenException(); return this.prisma.notification.update({ where: { id }, data: { readAt: new Date() } }); }
  async readAll(user: AuthenticatedUser) { const result = await this.prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } }); return { updated: result.count }; }
}
