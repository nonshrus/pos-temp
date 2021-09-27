import { IsInt, IsOptional, IsString } from 'class-validator';

export class CompletedTaxInvoiceDto {
  @IsOptional()
  @IsInt()
  tax_invoice_id: number;

  @IsOptional()
  @IsString()
  tax_invoice_no: string;
}
