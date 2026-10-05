import { Transform, Type } from 'class-transformer';
import {
  IsEnum, IsIn, IsNumber, IsOptional, IsPositive, IsString, IsUrl, MaxLength, MinLength,
} from 'class-validator';
import { Unit } from '@prisma/client';
import { KENYA_COUNTIES, normalizeCounty } from '../../common/counties';

export class CreateProduceDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  cropType: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  quantity: number;

  @IsOptional()
  @IsEnum(Unit)
  unit?: Unit;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  price: number; // KES per unit

  @IsString()
  @MinLength(2)
  location: string;

  @Transform(normalizeCounty)
  @IsIn(KENYA_COUNTIES, { message: 'county must be a valid Kenyan county' })
  county: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
