import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import type { UpdateProfileDto } from "./dto/update-profile.dto";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}
  async getProfile(user: AuthenticatedUser) { const profile = await this.prisma.user.findUnique({ where: { id: user.id }, select: { id: true, email: true, name: true, phone: true, avatarKey: true, role: true, createdAt: true, organizerProfile: true } }); if (!profile) throw new NotFoundException("User not found"); return profile; }
  updateProfile(user: AuthenticatedUser, dto: UpdateProfileDto) { return this.prisma.user.update({ where: { id: user.id }, data: dto, select: { id: true, email: true, name: true, phone: true, avatarKey: true, role: true, createdAt: true } }); }
}
