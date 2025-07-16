import { IsArray, IsString, IsIn, IsNotEmpty, IsNumber, IsOptional } from 'class-validator';

export class CreateWholesaleDto {
  @IsNotEmpty()
  @IsString()
  barcode: string;

  @IsNotEmpty()
  @IsArray()
  @IsString({ each: true })
  warehouse_code: string[];

  @IsOptional()
  @IsNumber()
  qty: number;

  @IsOptional()
  @IsString()
  @IsIn(['Y', 'N'])
  wholesale_state: string;

  @IsNotEmpty()
  @IsString()
  created_by: string;
}
