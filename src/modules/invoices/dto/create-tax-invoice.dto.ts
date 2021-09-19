import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateTaxInvoice {
  @IsNotEmpty()
  @IsInt()
  blh_pid: number;

  @IsNotEmpty()
  @IsString()
  uname: string;

  @IsOptional()
  @IsInt()
  pos_no: number;
}
