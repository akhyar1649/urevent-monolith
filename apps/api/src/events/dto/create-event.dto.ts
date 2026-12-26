import { Type } from "class-transformer";
import { IsArray, IsDateString, IsOptional, IsString, ValidateNested } from "class-validator";
import { CreateTicketTypeDto } from "./ticket-type.dto";

export class CreateEventDto {
  @IsString() name!: string;
  @IsString() slug!: string;
  @IsString() description!: string;
  @IsOptional() @IsString() longDescription?: string;
  @IsString() category!: string;
  @IsOptional() @IsString() bannerKey?: string;
  @IsDateString() startDate!: string;
  @IsDateString() endDate!: string;
  @IsString() venue!: string;
  @IsString() city!: string;
  @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CreateTicketTypeDto) ticketTypes?: CreateTicketTypeDto[];
}
