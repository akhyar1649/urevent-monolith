import { IsString, Matches, MinLength } from "class-validator";

export class ResetPasswordDto {
  @IsString() token!: string;
  @IsString() @MinLength(8) @Matches(/[A-Z]/) @Matches(/[0-9]/) password!: string;
}
