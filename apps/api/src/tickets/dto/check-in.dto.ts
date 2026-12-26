import { IsOptional, IsString, IsUUID } from "class-validator";

export class CheckInDto {
  @IsOptional() @IsUUID() eventId?: string;
  @IsOptional() @IsString() signature?: string;
}
