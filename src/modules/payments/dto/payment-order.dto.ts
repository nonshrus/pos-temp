import { Type } from 'class-transformer';
import { IsNotEmpty } from 'class-validator';

export class PaymentOrderDto {
  @IsNotEmpty()
  @Type(() => Number)
  amount_credit?: string;
  @IsNotEmpty()
  @Type(() => Number)
  amount_transfer?: string;
  @IsNotEmpty()
  @Type(() => Number)
  cash_received?: string;
  @IsNotEmpty()
  @Type(() => Number)
  score_discount?: string;
  @Type(() => Boolean)
  @IsNotEmpty()
  is_delivery?: boolean;
}
