import { Type } from 'class-transformer';
import { IsOptional } from 'class-validator';
import { QueryOption } from 'src/common/query-option';

export class GetAllProducts extends QueryOption {
  @IsOptional()
  warehouse_code?: string;

  @IsOptional()
  @Type(() => Boolean)
  only_member = false;
}
