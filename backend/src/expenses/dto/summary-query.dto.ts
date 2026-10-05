import { IsDateString, IsOptional } from 'class-validator';

export class SummaryQueryDto {
  @IsOptional() @IsDateString()
  from?: string; // e.g. 2026-03-01

  @IsOptional() @IsDateString()
  to?: string;   // e.g. 2026-08-31 (inclusive)
}
