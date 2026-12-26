import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService, type JwtSignOptions } from "@nestjs/jwt";
import { User, UserRole } from "@prisma/client";
import argon2 from "argon2";
import { createHash, randomBytes } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import type { LoginDto } from "./dto/login.dto";
import type { RegisterDto } from "./dto/register.dto";

export interface AuthTokens { accessToken: string; refreshToken: string; user: { id: string; email: string; name: string; role: UserRole } }

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService, private readonly config: ConfigService) {}

  private publicUser(user: User) { return { id: user.id, email: user.email, name: user.name, role: user.role }; }
  private hashToken(token: string) { return createHash("sha256").update(token).digest("hex"); }

  private async issueTokens(user: User): Promise<AuthTokens> {
    const expiresIn = this.config.get<string>("ACCESS_TOKEN_TTL", "15m") as JwtSignOptions["expiresIn"];
    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email, name: user.name, role: user.role }, { secret: this.config.getOrThrow<string>("JWT_ACCESS_SECRET"), expiresIn });
    const refreshToken = randomBytes(48).toString("base64url");
    const days = this.config.get<number>("REFRESH_TOKEN_TTL_DAYS", 30);
    await this.prisma.refreshToken.create({ data: { tokenHash: this.hashToken(refreshToken), userId: user.id, expiresAt: new Date(Date.now() + days * 86400000) } });
    return { accessToken, refreshToken, user: this.publicUser(user) };
  }

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException("Email is already registered");
    const user = await this.prisma.user.create({ data: { email, name: dto.name.trim(), phone: dto.phone, passwordHash: await argon2.hash(dto.password), role: UserRole.CUSTOMER } });
    return this.issueTokens(user);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.trim().toLowerCase() } });
    if (!user?.passwordHash || !(await argon2.verify(user.passwordHash, dto.password))) throw new UnauthorizedException("Invalid email or password");
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string) {
    if (!refreshToken) throw new UnauthorizedException("Refresh token required");
    const tokenRecord = await this.prisma.refreshToken.findUnique({ where: { tokenHash: this.hashToken(refreshToken) }, include: { user: true } });
    if (!tokenRecord || tokenRecord.revokedAt || tokenRecord.expiresAt < new Date()) throw new UnauthorizedException("Invalid or expired refresh token");
    const next = await this.issueTokens(tokenRecord.user);
    await this.prisma.refreshToken.update({ where: { id: tokenRecord.id }, data: { revokedAt: new Date(), replacedBy: this.hashToken(next.refreshToken) } });
    return next;
  }

  async logout(refreshToken?: string) { if (refreshToken) await this.prisma.refreshToken.updateMany({ where: { tokenHash: this.hashToken(refreshToken), revokedAt: null }, data: { revokedAt: new Date() } }); }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!user) return { accepted: true };
    const rawToken = randomBytes(32).toString("base64url");
    await this.prisma.passwordResetToken.create({ data: { tokenHash: this.hashToken(rawToken), userId: user.id, expiresAt: new Date(Date.now() + 15 * 60000) } });
    return { accepted: true, devToken: this.config.get("NODE_ENV") === "production" ? undefined : rawToken };
  }

  async resetPassword(token: string, password: string) {
    const record = await this.prisma.passwordResetToken.findUnique({ where: { tokenHash: this.hashToken(token) } });
    if (!record || record.usedAt || record.expiresAt < new Date()) throw new UnauthorizedException("Invalid or expired reset token");
    await this.prisma.$transaction([this.prisma.user.update({ where: { id: record.userId }, data: { passwordHash: await argon2.hash(password) } }), this.prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }), this.prisma.refreshToken.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } })]);
    return { reset: true };
  }
}
