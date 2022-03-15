export class UpdateSaleOrderDto {
  username?: string;
  pos_no?: number;
  warehouse_code?: string;
  flag?: string; // ประเภทการขาย (H=wholesale , P=retailsale/piece)
  customer_code?: string;
  customer_branch_code?: string;
  remark?: string;
}
