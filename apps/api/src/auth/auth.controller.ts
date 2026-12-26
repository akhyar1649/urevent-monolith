import { Body, Controller, Get, Post, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import { AuthService } from "./auth.service";
import { ForgotPasswordDto } from "./dto/forgot-password.dto";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";

const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  private setTokens(response: Response, tokens: { accessToken: string; refreshToken: string }) { response.cookie("urevent_access", tokens.accessToken, { ...cookieOptions, maxAge: 15 * 60000 }); response.cookie("urevent_refresh", tokens.refreshToken, { ...cookieOptions, maxAge: 30 * 86400000, path: "/api/v1/auth" }); }

  @Post("register") async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) response: Response) { const tokens = await this.auth.register(dto); this.setTokens(response, tokens); return { user: tokens.user }; }
  @Post("login") async login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response) { const tokens = await this.auth.login(dto); this.setTokens(response, tokens); return { user: tokens.user }; }
  @Post("refresh") async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) { const tokens = await this.auth.refresh(request.cookies?.urevent_refresh); this.setTokens(response, tokens); return { user: tokens.user }; }
  @Post("logout") async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) { await this.auth.logout(request.cookies?.urevent_refresh); response.clearCookie("urevent_access", cookieOptions); response.clearCookie("urevent_refresh", { ...cookieOptions, path: "/api/v1/auth" }); return { loggedOut: true }; }
  @Get("me") @UseGuards(JwtAuthGuard) me(@CurrentUser() user: AuthenticatedUser) { return { user }; }
  @Post("forgot-password") forgot(@Body() dto: ForgotPasswordDto) { return this.auth.forgotPassword(dto.email); }
  @Post("reset-password") reset(@Body() dto: ResetPasswordDto) { return this.auth.resetPassword(dto.token, dto.password); }
}
