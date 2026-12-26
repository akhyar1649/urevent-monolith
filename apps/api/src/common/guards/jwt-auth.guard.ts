import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import type { Request } from "express";
import type { AuthenticatedRequest } from "../types/authenticated-request";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly config: ConfigService) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest & Request>();
    const bearer = request.headers.authorization?.startsWith("Bearer ") ? request.headers.authorization.slice(7) : undefined;
    const token = request.cookies?.urevent_access ?? bearer;
    if (!token) throw new UnauthorizedException("Authentication required");
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; email: string; name: string; role: AuthenticatedRequest["user"]["role"] }>(token, { secret: this.config.getOrThrow<string>("JWT_ACCESS_SECRET") });
      request.user = { id: payload.sub, email: payload.email, name: payload.name, role: payload.role };
      return true;
    } catch { throw new UnauthorizedException("Invalid or expired access token"); }
  }
}
