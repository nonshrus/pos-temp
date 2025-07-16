export interface CreateWholesaleInterface {
  qty?: number;
  wholesale_state?: string;
  unit_code: string;
  unit_conv: number;
  price: number;
  created_by: string;
  created_date: Date;
}
