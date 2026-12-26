import { ForbiddenException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../common/types/authenticated-request";

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}
  async organizerOverview(user: AuthenticatedUser) {
    const organizer = await this.prisma.organizerProfile.findUnique({ where: { userId: user.id } });
    if (!organizer && user.role !== "ADMIN") throw new ForbiddenException("Organizer profile is required");
    const events = await this.prisma.event.findMany({ where: organizer ? { organizerId: organizer.id } : undefined, select: { id: true } });
    const eventIds = events.map((event) => event.id);
    const [revenue, ticketsSold, inventory, orders, paidOrders, checkIns] = await Promise.all([
      this.prisma.order.aggregate({ where: { eventId: { in: eventIds }, status: "PAID" }, _sum: { total: true } }),
      this.prisma.ticket.count({ where: { eventId: { in: eventIds } } }),
      this.prisma.ticketType.aggregate({ where: { eventId: { in: eventIds } }, _sum: { quantity: true, sold: true, reserved: true } }),
      this.prisma.order.count({ where: { eventId: { in: eventIds } } }),
      this.prisma.order.count({ where: { eventId: { in: eventIds }, status: "PAID" } }),
      this.prisma.ticketScan.count({ where: { ticket: { eventId: { in: eventIds } }, result: "VALID" } }),
    ]);
    return { grossRevenue: Number(revenue._sum.total ?? 0), ticketsSold, remainingInventory: (inventory._sum.quantity ?? 0) - (inventory._sum.sold ?? 0) - (inventory._sum.reserved ?? 0), orders, paidOrders, checkIns };
  }
}
