import { Type } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';
import { QueryOption } from './query-option';

export class GetAllProducts extends QueryOption {
  @IsOptional()
  warehouse_code?: string;

  @IsOptional()
  @Type(() => Boolean)
  only_member = false;
}
