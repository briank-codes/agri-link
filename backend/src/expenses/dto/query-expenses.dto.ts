import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { ExpenseCategory } from '@prisma/client';

export class QueryExpensesDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number = 1;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limit?: number = 20;

  @IsOptional() @IsString()
  season?: string;

  @IsOptional() @IsEnum(ExpenseCategory)
  category?: ExpenseCategory;
}
