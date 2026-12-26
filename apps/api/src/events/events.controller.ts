import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import { CreateEventDto } from "./dto/create-event.dto";
import { CreateTicketTypeDto, UpdateTicketTypeDto } from "./dto/ticket-type.dto";
import { ListEventsDto } from "./dto/list-events.dto";
import { UpdateEventDto } from "./dto/update-event.dto";
import { EventsService } from "./events.service";

@Controller()
export class EventsController {
  constructor(private readonly events: EventsService) {}
  @Get("events") list(@Query() query: ListEventsDto) { return this.events.list(query); }
  @Get("events/:slug") getBySlug(@Param("slug") slug: string) { return this.events.getBySlug(slug); }
  @Get("organizer/events") @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ORGANIZER, UserRole.ADMIN) owned(@CurrentUser() user: AuthenticatedUser) { return this.events.listOwned(user); }
  @Post("organizer/events") @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ORGANIZER, UserRole.ADMIN) create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateEventDto) { return this.events.create(user, dto); }
  @Patch("organizer/events/:id") @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ORGANIZER, UserRole.ADMIN) update(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateEventDto) { return this.events.update(user, id, dto); }
  @Post("organizer/events/:id/publish") @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ORGANIZER, UserRole.ADMIN) publish(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string) { return this.events.publish(user, id); }
  @Post("events/:id/ticket-types") @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ORGANIZER, UserRole.ADMIN) addTicketType(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Body() dto: CreateTicketTypeDto) { return this.events.addTicketType(user, id, dto); }
  @Patch("events/:id/ticket-types/:ticketTypeId") @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ORGANIZER, UserRole.ADMIN) updateTicketType(@CurrentUser() user: AuthenticatedUser, @Param("id", ParseUUIDPipe) id: string, @Param("ticketTypeId", ParseUUIDPipe) ticketTypeId: string, @Body() dto: UpdateTicketTypeDto) { return this.events.updateTicketType(user, id, ticketTypeId, dto); }
}
