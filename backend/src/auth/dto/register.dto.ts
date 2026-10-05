import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MinLength,
  ValidateIf,
} from 'class-validator';

// ADMIN is intentionally NOT allowed at public registration.
export const REGISTERABLE_ROLES = ['FARMER', 'BUYER', 'AGROVET'] as const;
export type RegisterableRole = (typeof REGISTERABLE_ROLES)[number];

export class RegisterDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  password: string;

  @IsString()
  @MinLength(2)
  fullName: string;

  @IsOptional()
  @Matches(/^(\+254|0)[17]\d{8}$/, { message: 'Phone must be a valid Kenyan number' })
  phone?: string;

  @IsIn(REGISTERABLE_ROLES, { message: 'Role must be FARMER, BUYER or AGROVET' })
  role: RegisterableRole;

  // FARMER and AGROVET need a county
  @ValidateIf((o) => o.role === 'FARMER' || o.role === 'AGROVET')
  @IsString()
  @MinLength(2)
  county?: string;

  @IsOptional()
  @IsString()
  location?: string;

  // AGROVET only
  @ValidateIf((o) => o.role === 'AGROVET')
  @IsString()
  @MinLength(2)
  shopName?: string;

  // BUYER only (optional)
  @IsOptional()
  @IsString()
  businessName?: string;
}
