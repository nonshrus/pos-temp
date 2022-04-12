import { Type } from 'class-transformer';
import { IsInt, IsString } from 'class-validator';

export class GetAllOrderReturnQuery {
  @IsInt()
  @Type(() => Number)
  limit?: number;

  @IsInt()
  @Type(() => Number)
  offset?: number;

  @IsInt()
  @Type(() => Number)
  page?: number;

  @IsInt()
  @Type(() => Number)
  pageSize?: number;

  @IsString()
  @Type(() => String)
  pos_no?: string;

  @IsString()
  @Type(() => String)
  warehouse_code?: string;

  @IsString()
  @Type(() => String)
  date?: string;

  @IsString()
  @Type(() => String)
  status?: string;
}
