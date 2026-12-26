import { Controller, Get, HttpException, HttpStatus } from "@nestjs/common";
import { CacheService } from "../cache/cache.service";
import { PrismaService } from "../prisma/prisma.service";

@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService, private readonly cache: CacheService) {}
  @Get("live") live() { return { status: "ok", service: "urevent-api" }; }
  @Get("ready") async ready() { try { await this.prisma.$queryRaw`SELECT 1`; const redis = await this.cache.ping(); return { status: "ok", dependencies: { database: "ok", redis } }; } catch { throw new HttpException({ status: "unavailable", dependencies: { database: "unavailable" } }, HttpStatus.SERVICE_UNAVAILABLE); } }
  @Get() async health() { return { ...(await this.live()), readiness: await this.ready() }; }
}
