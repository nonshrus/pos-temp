import { IsInt, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateSaleOrderItemDto {
  @IsNotEmpty()
  barcode: string;
  @IsNotEmpty()
  sale_qty: string;
  @IsNotEmpty()
  line_type: string;
  @IsOptional()
  items?: string[];
  // @IsNotEmpty()
  // customer_code: string;
  // unit_code: string;
  unit_conversion?: number;
  // sopricunit;
  // socstunit;
}
