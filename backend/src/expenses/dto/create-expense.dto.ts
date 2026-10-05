import { Type } from 'class-transformer';
import {
  IsDateString, IsEnum, IsNumber, IsOptional, IsPositive, IsString, MaxLength, MinLength,
} from 'class-validator';
import { ExpenseCategory } from '@prisma/client';

export class CreateExpenseDto {
  @IsEnum(ExpenseCategory)
  category: ExpenseCategory;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount: number; // KES

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @IsString()
  @MinLength(3)
  @MaxLength(40)
  season: string; // e.g. "2026-long-rains"

  @IsOptional()
  @IsDateString()
  incurredAt?: string; // defaults to now
}
