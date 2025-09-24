import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateSaleOrderItemDto {
  @IsNotEmpty()
  barcode: string;
  @IsNotEmpty()
  sale_qty: string;
  @IsNotEmpty()
  line_type: string;
  @IsOptional()
  items?: string[];
  @IsString()
  @IsOptional()
  price_discount: string;
  // @IsNotEmpty()
  // customer_code: string;
  unit_code: string;
  unit_conversion?: number;
  // sopricunit;
  // socstunit;
}
