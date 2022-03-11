import { IsInt, IsNotEmpty } from 'class-validator';

export class CreateSaleOrderItemDto {
  @IsNotEmpty()
  barcode: string;
  @IsNotEmpty()
  sale_qty: string;
  @IsNotEmpty()
  line_type: string;
  // @IsNotEmpty()
  // customer_code: string;
  // unit_code: string;
  unit_conversion: number;
  // sopricunit;
  // socstunit;
}
