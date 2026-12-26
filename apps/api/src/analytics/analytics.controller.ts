import { Controller, Get, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import { AnalyticsService } from "./analytics.service";

@Controller("organizer/analytics")
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}
  @Get() get(@CurrentUser() user: AuthenticatedUser) { return this.analytics.organizerOverview(user); }
}
