import { CashierReceiveEntity } from '../entities/cashier-receive.entity';

export class CashierReceiveDto extends CashierReceiveEntity {}
export class reportData {
  daily: {
    // get only on date now
    sale: number;
    point_sale: number;
    percentage_sale: number;
  };
  monthly: {
    // sum all data
    sale: number;
    point_sale: number;
    percentage_sale: number;
  };
  bill_count: {
    today: number; // on this date
    on_month: number; // all
  };
  amount: {
    amount_per_bill: number;
    point_amount_per_bill: number;
    percentage: number;
  };
  total_cost_sale: number;
  total_cost_total: number;
  normal_customer_percentage: number;
  customer_percentage: number;
  cash_method: {
    total_bill: number;
    amount: number;
    parcentage: number;
  };
  credit_method: {
    total_bill: number;
    amount: number;
    parcentage: number;
  };
  transfer_method: {
    total_bill: number;
    amount: number;
    parcentage: number;
  };
}
