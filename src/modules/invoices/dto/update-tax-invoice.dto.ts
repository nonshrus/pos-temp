import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateTaxInvoiceDto {
  @IsNotEmpty()
  @IsString()
  username: string;

  @IsOptional()
  @IsString()
  customer_code: string;

  @IsOptional()
  @IsString()
  customer_branch_code: string;

  @IsOptional()
  @IsString()
  remark: string;

  @IsOptional()
  @IsInt()
  term: number;
}
