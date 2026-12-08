import { SELF_ASSIGNABLE } from '../../common/rbac';
import { RoleKey } from '@prisma/client';
import { ArrayMaxSize, IsArray, IsEmail, IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString() @IsNotEmpty() @MaxLength(80)
  name!: string;

  @IsEmail() @MaxLength(254)
  email!: string;

  @IsString() @MinLength(8) @MaxLength(72)
  password!: string;

  /** Self-selected account types (e.g. FOUNDER, NGO). Admin roles are rejected. */
  @IsOptional() @IsArray() @ArrayMaxSize(7) @IsIn(SELF_ASSIGNABLE, { each: true, message: 'accountTypes may only contain user account types' })
  accountTypes?: RoleKey[];
}

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString() @IsNotEmpty() @MaxLength(200)
  password!: string;
}

export class RefreshDto {
  @IsString() @IsNotEmpty()
  refreshToken!: string;
}
