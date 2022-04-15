import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString } from 'class-validator';

export class GetAllTaxInvoice {
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  page?: number;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  pageSize?: number;

  @IsOptional()
  @IsString()
  @Type(() => String)
  pos_no?: string;

  @IsOptional()
  @IsString()
  @Type(() => String)
  warehouse_code?: string;

  @IsOptional()
  @IsString()
  @Type(() => String)
  date?: string;

  @IsOptional()
  @IsString()
  @Type(() => String)
  status?: string;
}
