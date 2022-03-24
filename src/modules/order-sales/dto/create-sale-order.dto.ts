import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateSaleOrderDto {
  @IsNotEmpty()
  @IsString()
  username: string;
  @IsNotEmpty()
  @IsString()
  pos_no: string;
  @IsNotEmpty()
  warehouse_code: string;
  @IsOptional()
  @IsString()
  flag: string; // ประเภทการขาย (H=wholesale , P=retailsale/piece)
  @IsOptional()
  @IsString()
  customer_code: string;
  @IsOptional()
  @IsString()
  customer_branch_code: string;
}
