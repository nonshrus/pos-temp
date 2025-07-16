import { IsString, IsOptional } from 'class-validator';

export class DeleteWholesaleDto {
  @IsOptional()
  @IsString()
  barcode: string;

  @IsOptional()
  @IsString()
  warehouse_code: string;
}
