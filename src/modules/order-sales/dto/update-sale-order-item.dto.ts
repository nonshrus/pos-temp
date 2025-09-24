import { Type } from 'class-transformer';
import { IsOptional, IsString } from 'class-validator';

export class UpdateOrderItemDto {
  @IsString()
  @IsOptional()
  sale_qty: string;
  @IsString()
  @IsOptional()
  line_type: string;
  @IsString()
  @IsOptional()
  unit_code: string;
  @IsString()
  @IsOptional()
  unit_conversion: string;
  @IsString()
  @IsOptional()
  price_discount: string;

  @IsOptional()
  barcode?: string;
  @IsOptional()
  items?: string[];
}
