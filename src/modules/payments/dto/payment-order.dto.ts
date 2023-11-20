import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsBooleanString, IsNotEmpty, IsOptional } from 'class-validator';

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
  @Transform(({ value }) => {
    return [true, 'enabled', 'true'].indexOf(value) > -1;
  })
  @IsOptional()
  is_delivery?: boolean;
}
