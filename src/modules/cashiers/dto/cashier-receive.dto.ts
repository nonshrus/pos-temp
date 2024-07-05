import { CashierReceiveEntity } from '../entities/cashier-receive.entity';

export class CashierReceiveDto extends CashierReceiveEntity {}
export class reportData {
  daily: {
    // get only on date now
    sale: string;
    point_sale: string;
    percentage_sale: string;
  };
  monthly: {
    // sum all data
    sale: string;
    point_sale: string;
    percentage_sale: string;
  };
  bill_count: {
    today: string; // on this date
    on_month: string; // all
  };
  amount: {
    amount_per_bill: string;
    point_amount_per_bill: string;
    percentage: string;
  };
  total_cost_sale: string;
  total_cost_total: string;
  normal_customer: string;
  normal_customer_percentage: string;
  customer: string;
  customer_percentage: string;
  cash_method: {
    total_bill: string;
    amount: string;
    percentage: string;
  };
  credit_method: {
    total_bill: string;
    amount: string;
    percentage: string;
  };
  transfer_method: {
    total_bill: string;
    amount: string;
    percentage: string;
  };
}
