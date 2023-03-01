import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsBooleanString, IsNotEmpty } from 'class-validator';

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
  // @Transform(value => {
  //   if (typeof value !== 'boolean') {
  //     return false
  //   }
  //   return value
  // })
  is_delivery?: boolean;
}

