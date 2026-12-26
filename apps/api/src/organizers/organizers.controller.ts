import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import { OrganizersService } from "./organizers.service";
import { UpdateOrganizerDto, UpsertOrganizerDto } from "./dto/upsert-organizer.dto";

@Controller()
export class OrganizersController {
  constructor(private readonly organizers: OrganizersService) {}
  @Get("organizers/:slug") publicProfile(@Param("slug") slug: string) { return this.organizers.publicProfile(slug); }
  @Get("organizer/profile") @UseGuards(JwtAuthGuard) current(@CurrentUser() user: AuthenticatedUser) { return this.organizers.current(user); }
  @Post("organizer/profile") @UseGuards(JwtAuthGuard) upsert(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpsertOrganizerDto) { return this.organizers.upsert(user, dto); }
  @Patch("organizer/profile") @UseGuards(JwtAuthGuard) update(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateOrganizerDto) { return this.organizers.update(user, dto); }
}
