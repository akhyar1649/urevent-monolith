import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { Roles } from "../common/decorators/roles.decorator";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import { CreateOrderDto } from "./dto/create-order.dto";
import { OrdersService } from "./orders.service";

@Controller()
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Post("orders") create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateOrderDto) { return this.orders.create(user, dto); }
  @Get("orders/:id") get(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string) { return this.orders.getForUser(user, id); }
  @Get("me/orders") list(@CurrentUser() user: AuthenticatedUser) { return this.orders.listForUser(user); }
  @Get("organizer/orders") @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ORGANIZER, UserRole.ADMIN) listForOrganizer(@CurrentUser() user: AuthenticatedUser) { return this.orders.listForOrganizer(user); }
}
