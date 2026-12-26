import { IsEmail, IsNotEmpty, IsObject, IsOptional, IsString, Matches, MinLength } from "class-validator";

export class UpsertOrganizerDto {
  @IsString() @IsNotEmpty() @MinLength(2) @Matches(/\S/) name!: string;
  @IsString() @MinLength(3) slug!: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() logoKey?: string;
  @IsEmail() contactEmail!: string;
  @IsOptional() @IsObject() socialLinks?: Record<string, string>;
}

export class UpdateOrganizerDto {
  @IsOptional() @IsString() @IsNotEmpty() @MinLength(2) @Matches(/\S/) name?: string;
  @IsOptional() @IsString() @MinLength(3) slug?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() logoKey?: string;
  @IsOptional() @IsEmail() contactEmail?: string;
  @IsOptional() @IsObject() socialLinks?: Record<string, string>;
}
