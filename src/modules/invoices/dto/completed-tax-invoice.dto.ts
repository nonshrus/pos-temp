import { IsInt, IsOptional, IsString } from 'class-validator';

export class CompletedTaxInvoiceDto {
  @IsOptional()
  @IsString()
  tax_invoice_id: string;

  @IsOptional()
  @IsString()
  tax_invoice_no: string;
}
