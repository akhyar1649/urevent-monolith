import { IsOptional, IsString, IsUUID } from "class-validator";

export class CreateOrderDto {
  @IsUUID() reservationId!: string;
  @IsOptional() @IsString() paymentMethod?: string;
}
