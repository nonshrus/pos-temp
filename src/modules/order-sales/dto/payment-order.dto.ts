import { IsOptional, IsString } from 'class-validator';

export class PaymentOrderDto {
  @IsOptional()
  @IsString()
  amount_credit?: string;
  @IsOptional()
  @IsString()
  amount_transfer?: string;
  @IsOptional()
  @IsString()
  amount_cash?: string;
  @IsOptional()
  @IsString()
  cash_receive?: string;
  @IsOptional()
  @IsString()
  score_use?: string;
  // payment_amount?: string;
  // payment_type?: string; // credit_card | cash | transfer
}

// export class BulkPaymentOrderDto extends PaymentOrderDto {
//   payments?: PaymentOrderDto[];
// }
