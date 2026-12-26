import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import { CheckInDto } from "./dto/check-in.dto";
import { TicketsService } from "./tickets.service";

@Controller("tickets")
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}
  @Get(":id") @UseGuards(JwtAuthGuard) get(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string) { return this.tickets.get(user, id); }
  @Post(":code/check-in") @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ORGANIZER, UserRole.STAFF, UserRole.ADMIN) checkIn(@CurrentUser() user: AuthenticatedUser, @Param("code") code: string, @Body() dto: CheckInDto) { return this.tickets.checkIn(user, code, dto); }
}
