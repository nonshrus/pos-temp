import { Type } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SearchProductsDto {
  @IsNotEmpty()
  @IsString()
  q: string;

  @IsOptional()
  warehouse_code?: string;

  @IsOptional()
  @Type(() => Boolean)
  only_member = false;
}
