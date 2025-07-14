export class CreateDepositDto {
  warehouse_no: string;
  customer_no: string;
  customer_name: string;
  total_amount: number;
  current_amount: number;
  deposit_total: number;
  deposit_date: Date;
  deposit_payment_method: string;
  created_by: string;
  items: CreateDepositItemDto[];
}

export class CreateDepositItemDto {
  barcode: string;
  qty: number;
  price: number;
  name: string;
  type: string;
  uom: string;
  discount: string;
}
