import { TicketTypeStatus } from "@prisma/client";
import { IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateTicketTypeDto {
  @IsString() name!: string;
  @IsNumber() @Min(0) price!: number;
  @IsInt() @Min(1) quantity!: number;
  @IsDateString() salesStart!: string;
  @IsDateString() salesEnd!: string;
  @IsInt() @Min(1) maxPurchase!: number;
  @IsOptional() @IsEnum(TicketTypeStatus) status?: TicketTypeStatus;
}

export class UpdateTicketTypeDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsNumber() @Min(0) price?: number;
  @IsOptional() @IsInt() @Min(1) quantity?: number;
  @IsOptional() @IsDateString() salesStart?: string;
  @IsOptional() @IsDateString() salesEnd?: string;
  @IsOptional() @IsInt() @Min(1) maxPurchase?: number;
  @IsOptional() @IsEnum(TicketTypeStatus) status?: TicketTypeStatus;
}
