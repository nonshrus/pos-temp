import { IsNotEmpty, IsNumberString, IsString } from 'class-validator';

export class GeneratePromptpayBillRequest {
  @IsNotEmpty()
  @IsNumberString()
  amount: string;

  @IsNotEmpty()
  @IsString()
  order_no: string;
}
