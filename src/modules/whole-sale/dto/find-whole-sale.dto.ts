import { IsOptional, IsString, IsNumber } from 'class-validator';

export class FindWholesaleDto {
  @IsOptional()
  @IsNumber()
  page: number;

  @IsOptional()
  @IsNumber()
  limit: number;

  @IsOptional()
  @IsString()
  search: string;

  @IsOptional()
  @IsString()
  warehouse_code: string;

  @IsOptional()
  @IsString()
  dm: string;

  @IsOptional()
  @IsString()
  rm: string;

  @IsOptional()
  @IsString()
  wholesale_state: string;
}
