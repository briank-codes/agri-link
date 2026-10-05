import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateProduceDto } from './create-produce.dto';

export class UpdateProduceDto extends PartialType(CreateProduceDto) {
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}
