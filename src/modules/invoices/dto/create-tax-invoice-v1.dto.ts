import { IsNotEmpty, IsString } from 'class-validator';

export class CreateTaxInvoiceV1Dto {
  @IsNotEmpty()
  @IsString()
  username: string;

  @IsNotEmpty()
  @IsString()
  pos_no: string;

  @IsNotEmpty()
  @IsString()
  warehouse_code: string;
}
