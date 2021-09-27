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

  @IsOptional()
  @IsString()
  pos_no: string;
}
