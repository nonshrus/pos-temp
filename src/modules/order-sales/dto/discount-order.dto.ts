import { Type } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class DiscountOrderDto {
  // discount order
  @IsOptional()
  @Type(() => Number)
  discount: number;
  @IsOptional()
  @IsString()
  discount_type: string;
  // type of discount order
  @IsNotEmpty()
  @IsString()
  event_type: string;
  // coupon code discount
  @IsOptional()
  @IsString()
  coupon: string;
}
