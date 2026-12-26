import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { JobsService } from "../jobs/jobs.service";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import type { MidtransWebhookDto } from "./dto/midtrans-webhook.dto";

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService, private readonly jobs: JobsService) {}

  async createSnap(orderId: string, user: AuthenticatedUser) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, userId: user.id }, include: { payment: true, items: true } });
    if (!order) throw new BadRequestException("Order not found");
    if (order.status !== "AWAITING_PAYMENT" || !order.payment) throw new ConflictException("Order is not awaiting payment");
    const serverKey = this.config.get<string>("MIDTRANS_SERVER_KEY");
    if (!serverKey) return { orderId: order.id, reference: order.reference, snapToken: `sandbox-snap-${order.reference}`, clientKey: null, amount: Number(order.total), mode: "mock" };
    const response = await fetch("https://app.sandbox.midtrans.com/snap/v1/transactions", { method: "POST", headers: { Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`, "Content-Type": "application/json" }, body: JSON.stringify({ transaction_details: { order_id: order.reference, gross_amount: Number(order.total) }, item_details: order.items.map((item) => ({ id: item.ticketTypeId, price: Number(item.price), quantity: item.quantity, name: item.nameSnapshot })) }) });
    if (!response.ok) throw new ConflictException("Midtrans transaction could not be created");
    const data = await response.json() as { token: string; redirect_url?: string };
    return { orderId: order.id, reference: order.reference, snapToken: data.token, redirectUrl: data.redirect_url, clientKey: this.config.get<string>("MIDTRANS_CLIENT_KEY") ?? null, amount: Number(order.total), mode: "midtrans" };
  }

  private verifySignature(payload: MidtransWebhookDto) {
    const key = this.config.get<string>("MIDTRANS_SERVER_KEY");
    if (!key) throw new UnauthorizedException("MIDTRANS_SERVER_KEY is not configured");
    const raw = `${payload.order_id}${payload.status_code}${payload.gross_amount}${key}`;
    const expected = createHash("sha512").update(raw).digest("hex");
    if (expected !== payload.signature_key) throw new UnauthorizedException("Invalid Midtrans signature");
  }

  async handleWebhook(payload: MidtransWebhookDto) {
    this.verifySignature(payload);
    const rawPayload = JSON.parse(JSON.stringify(payload)) as Prisma.InputJsonValue;
    const externalKey = `${payload.transaction_id ?? payload.order_id}:${payload.transaction_status}:${payload.status_code}`;
    try { await this.prisma.paymentWebhookEvent.create({ data: { provider: "MIDTRANS", externalKey, payload: rawPayload } }); } catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { received: true, duplicate: true }; throw error; }
    const order = await this.prisma.order.findUnique({ where: { reference: payload.order_id }, include: { payment: true, user: { select: { name: true } }, reservation: { include: { ticketType: true } }, items: true } });
    if (!order || !order.payment) throw new BadRequestException("Order for webhook not found");
    const grossAmount = Number(payload.gross_amount);
    if (Math.round(grossAmount) !== Math.round(Number(order.total))) throw new BadRequestException("Webhook amount does not match order");
    const success = payload.transaction_status === "settlement" || (payload.transaction_status === "capture" && payload.fraud_status !== "deny");
    const failed = ["deny", "cancel", "expire", "failure"].includes(payload.transaction_status);
    if (!success && !failed) { await this.prisma.payment.update({ where: { orderId: order.id }, data: { status: "PENDING", providerOrderId: payload.transaction_id, method: payload.payment_type, rawResponse: rawPayload, lastEventKey: createHash("sha256").update(externalKey).digest("hex") } }); await this.prisma.order.update({ where: { id: order.id }, data: { status: "AWAITING_PAYMENT" } }); return { received: true, status: "PENDING" }; }
    if (failed) { await this.prisma.$transaction(async (tx) => { if (order.reservation?.status === "RESERVED") { await tx.reservation.update({ where: { id: order.reservation.id }, data: { status: payload.transaction_status === "expire" ? "EXPIRED" : "CANCELLED" } }); await tx.ticketType.update({ where: { id: order.reservation.ticketTypeId }, data: { reserved: { decrement: order.reservation.quantity } } }); } await tx.payment.update({ where: { orderId: order.id }, data: { status: payload.transaction_status === "expire" ? "EXPIRED" : "FAILED", providerOrderId: payload.transaction_id, method: payload.payment_type, rawResponse: rawPayload, lastEventKey: createHash("sha256").update(externalKey).digest("hex") } }); await tx.order.update({ where: { id: order.id }, data: { status: payload.transaction_status === "expire" ? "EXPIRED" : "FAILED" } }); }); return { received: true, status: "FAILED" }; }
    if (order.status === OrderStatus.PAID) return { received: true, duplicate: true, status: "PAID" };
    if (!order.reservation || order.reservation.status !== "RESERVED" || order.reservation.expiresAt < new Date()) throw new ConflictException("Reservation is no longer available");
    const signingSecret = this.config.get<string>("TICKET_SIGNING_SECRET", this.config.getOrThrow<string>("JWT_ACCESS_SECRET"));
    const tickets = await this.prisma.$transaction(async (tx) => {
      const reservation = order.reservation!;
      await tx.reservation.update({ where: { id: reservation.id }, data: { status: "PAID" } });
      await tx.ticketType.update({ where: { id: reservation.ticketTypeId }, data: { reserved: { decrement: reservation.quantity }, sold: { increment: reservation.quantity } } });
      await tx.payment.update({ where: { orderId: order.id }, data: { status: PaymentStatus.SUCCESS, providerOrderId: payload.transaction_id, method: payload.payment_type, paidAt: new Date(), rawResponse: rawPayload, lastEventKey: createHash("sha256").update(externalKey).digest("hex") } });
      await tx.order.update({ where: { id: order.id }, data: { status: OrderStatus.PAID } });
      const created = [];
      for (let index = 0; index < reservation.quantity; index += 1) { const code = `URV-${randomBytes(5).toString("hex").toUpperCase()}`; const nonce = randomBytes(16).toString("hex"); const signature = createHmac("sha256", signingSecret).update(`${code}:${order.eventId}:${nonce}`).digest("hex"); created.push(await tx.ticket.create({ data: { code, orderId: order.id, eventId: order.eventId, ticketTypeId: reservation.ticketTypeId, holderName: order.user.name, qrNonce: nonce, qrSignature: signature } })); }
      await tx.notification.createMany({ data: [{ userId: order.userId, type: "PAYMENT_SUCCESS", channel: "IN_APP", title: "Payment successful", description: `Your order ${order.reference} is confirmed.` }, { userId: order.userId, type: "TICKET_CREATED", channel: "IN_APP", title: "Your ticket is ready", description: `Your ${order.items[0]?.nameSnapshot ?? "event"} ticket is now available.` }] });
      return created;
    });
    await this.jobs.enqueue("ticket.email", { orderId: order.id, ticketIds: tickets.map((ticket) => ticket.id) });
    await this.jobs.enqueue("notification.send", { userId: order.userId, orderId: order.id });
    return { received: true, status: "PAID", ticketCount: tickets.length };
  }
}
