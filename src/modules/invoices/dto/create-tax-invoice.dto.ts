import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateTaxInvoice {
  @IsNotEmpty()
  @IsString()
  blh_pid: string;

  @IsOptional()
  @IsString()
  sono: string;

  @IsNotEmpty()
  @IsString()
  uname: string;

  @IsNotEmpty()
  @IsString()
  pos_no: string;

  @IsNotEmpty()
  @IsString()
  warehouse_code: string;
}
