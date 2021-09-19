import { IsInt, IsNotEmpty } from 'class-validator';

export class CreateTaxInvoice {
  @IsNotEmpty()
  @IsInt()
  blh_pid: number;
}
