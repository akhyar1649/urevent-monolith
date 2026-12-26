import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MinLength } from "class-validator";

export class RegisterDto {
  @IsEmail() email!: string;
  @IsString() @IsNotEmpty() @MinLength(2) @Matches(/\S/) name!: string;
  @IsString() @MinLength(8) @Matches(/[A-Z]/) @Matches(/[0-9]/) password!: string;
  @IsOptional() @IsString() phone?: string;
}
