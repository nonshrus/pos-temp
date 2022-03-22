import { IsNotEmpty, IsString } from 'class-validator';

export class CreateCustomerCouponDto {
  @IsNotEmpty()
  @IsString()
  customer_code: string;
  @IsNotEmpty()
  @IsString()
  issue_bill: string;
  @IsNotEmpty()
  @IsString()
  sale_amount: string;
}
