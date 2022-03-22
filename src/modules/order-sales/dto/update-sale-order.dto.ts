import { IsOptional, IsString } from 'class-validator';

export class UpdateSaleOrderDto {
  @IsOptional()
  @IsString()
  username?: string;
  @IsOptional()
  @IsString()
  pos_no?: string;
  @IsOptional()
  @IsString()
  warehouse_code?: string;
  @IsOptional()
  @IsString()
  flag?: string; // ประเภทการขาย (H=wholesale , P=retailsale/piece)
  @IsOptional()
  @IsString()
  customer_code?: string;
  @IsOptional()
  @IsString()
  customer_branch_code?: string;
  @IsOptional()
  @IsString()
  remark?: string;
}
