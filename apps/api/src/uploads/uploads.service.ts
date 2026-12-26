import { BadRequestException, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../common/types/authenticated-request";
import type { PresignUploadDto } from "./dto/presign-upload.dto";

@Injectable()
export class UploadsService {
  private readonly client: S3Client | null;
  constructor(private readonly config: ConfigService, private readonly prisma: PrismaService) {
    const endpoint = config.get<string>("R2_ENDPOINT");
    this.client = endpoint ? new S3Client({ region: "auto", endpoint, credentials: { accessKeyId: config.getOrThrow<string>("R2_ACCESS_KEY_ID"), secretAccessKey: config.getOrThrow<string>("R2_SECRET_ACCESS_KEY") } }) : null;
  }
  async presign(user: AuthenticatedUser, dto: PresignUploadDto) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(dto.mimeType)) throw new BadRequestException("Only JPEG, PNG, and WEBP uploads are supported");
    const key = `${dto.folder}/${user.id}/${randomUUID()}`;
    const bucket = this.config.get<string>("R2_BUCKET");
    if (!this.client || !bucket) return { key, uploadUrl: null, publicUrl: this.config.get<string>("R2_PUBLIC_URL") ? `${this.config.get<string>("R2_PUBLIC_URL")}/${key}` : null, mode: "metadata-only" };
    const uploadUrl = await getSignedUrl(this.client, new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: dto.mimeType, ContentLength: dto.size }), { expiresIn: 600 });
    await this.prisma.media.create({ data: { key, mimeType: dto.mimeType, size: dto.size, ownerId: user.id } });
    return { key, uploadUrl, publicUrl: this.config.get<string>("R2_PUBLIC_URL") ? `${this.config.get<string>("R2_PUBLIC_URL")}/${key}` : null, expiresIn: 600, mode: "r2" };
  }
}
