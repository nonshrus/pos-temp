import { Type } from 'class-transformer';
import { IsOptional } from 'class-validator';

export class SearchProductsDto {
  q?: string;

  @IsOptional()
  warehouse_code?: string;

  @IsOptional()
  @Type(() => Boolean)
  only_member = false;
}
