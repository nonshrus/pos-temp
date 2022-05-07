import { Type } from 'class-transformer';
import { IsInt, IsOptional } from 'class-validator';

export class QueryOption {
  @IsInt()
  @Type(() => Number)
  @IsOptional()
  limit?: number;

  @IsInt()
  @Type(() => Number)
  @IsOptional()
  pageSize?: number;

  @IsInt()
  @Type(() => Number)
  @IsOptional()
  page?: number;
}
