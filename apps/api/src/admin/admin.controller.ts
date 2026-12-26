import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import { AdminService } from "./admin.service";
import { SetEventStatusDto, SetOrganizerStatusDto } from "./dto/set-status.dto";

@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(private readonly admin: AdminService) {}
  @Get("users") users() { return this.admin.users(); }
  @Get("organizers") organizers() { return this.admin.organizers(); }
  @Get("events") events() { return this.admin.events(); }
  @Get("transactions") transactions() { return this.admin.transactions(); }
  @Get("refunds") refunds() { return this.admin.refunds(); }
  @Get("audit-logs") auditLogs() { return this.admin.auditLogs(); }
  @Patch("events/:id/status") setEventStatus(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: SetEventStatusDto) { return this.admin.setEventStatus(user, id, dto.status); }
  @Patch("organizers/:id/status") setOrganizerStatus(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: SetOrganizerStatusDto) { return this.admin.setOrganizerStatus(user, id, dto.status); }
}
