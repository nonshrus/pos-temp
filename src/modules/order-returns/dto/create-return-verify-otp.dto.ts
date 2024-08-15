import { IsString } from 'class-validator';

export class CreateReturnVerifyOtpDto {
  @IsString()
  rtno: string;

  @IsString()
  warehouse_code: string;

  @IsString()
  cashier_no: string;
}

export class GetReturnVerifyOtpDto {
  @IsString()
  rtno: string;

  @IsString()
  otp: string;
}
