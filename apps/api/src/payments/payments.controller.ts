import { Body, Controller, Param, ParseUUIDPipe, Post, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import { MidtransWebhookDto } from "./dto/midtrans-webhook.dto";
import { PaymentsService } from "./payments.service";

@Controller("payments")
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}
  @Post("midtrans/webhook") webhook(@Body() payload: MidtransWebhookDto) { return this.payments.handleWebhook(payload); }
  @Post(":orderId") @UseGuards(JwtAuthGuard) create(@CurrentUser() user: AuthenticatedUser, @Param("orderId", ParseUUIDPipe) orderId: string) { return this.payments.createSnap(orderId, user); }
}
