import { IsNotEmpty } from 'class-validator';

export class CreateSaleOrderDto {
  @IsNotEmpty()
  username: string;
  @IsNotEmpty()
  pos_no: number;
  @IsNotEmpty()
  warehouse_code: string;
  flag: string; // ประเภทการขาย (H=wholesale , P=retailsale/piece)
  customer_code: string;
  customer_branch_code: string;
}
