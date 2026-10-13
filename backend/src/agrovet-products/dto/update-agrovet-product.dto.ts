import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateAgrovetProductDto } from './create-agrovet-product.dto';

export class UpdateAgrovetProductDto extends PartialType(CreateAgrovetProductDto) {
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}

