import { Type } from 'class-transformer';
import { IsOptional, IsString } from 'class-validator';

export class PaymentOrderDto {
  @IsOptional()
  @Type(() => Number)
  amount_credit?: string;
  @IsOptional()
  @Type(() => Number)
  amount_transfer?: string;
  @IsOptional()
  @Type(() => Number)
  amount_cash?: string;
  @IsOptional()
  @Type(() => Number)
  cash_received?: string;
  @IsOptional()
  @Type(() => Number)
  score_discount?: string;
  // payment_amount?: string;
  // payment_type?: string; // credit_card | cash | transfer
}

// export class BulkPaymentOrderDto extends PaymentOrderDto {
//   payments?: PaymentOrderDto[];
// }
