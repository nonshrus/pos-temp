import { IsOptional } from 'class-validator';

export class UpdateOrderItemDto {
  @IsOptional()
  sale_qty: string;
  @IsOptional()
  line_type: string;
  // @IsNotEmpty()
  // customer_code: string;
  // unit_code: string;
  @IsOptional()
  unit_conversion: number;
}
