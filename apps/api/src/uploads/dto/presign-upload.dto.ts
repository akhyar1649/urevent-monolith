import { IsIn, IsInt, IsString, Max, Min } from "class-validator";

export class PresignUploadDto {
  @IsString() @IsIn(["events", "organizers", "avatars", "tickets"]) folder!: "events" | "organizers" | "avatars" | "tickets";
  @IsString() mimeType!: "image/jpeg" | "image/png" | "image/webp";
  @IsInt() @Min(1) @Max(5242880) size!: number;
}
