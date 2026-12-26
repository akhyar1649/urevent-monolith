import { IsInt, IsUUID, Min } from "class-validator";

export class CreateReservationDto {
  @IsUUID() ticketTypeId!: string;
  @IsInt() @Min(1) quantity!: number;
}
