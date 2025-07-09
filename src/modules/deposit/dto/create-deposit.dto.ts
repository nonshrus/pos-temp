export class CreateDepositDto {
  warehouse_no: string;
  customer_no: string;
  customer_name: string;
  payment_method: string;
  total_amount: number;
  current_amount: number;
  deposit_total: number;
  deposit_date: Date;
  deposit_payment_method: string;
  created_by: string;
  items: [];
}
