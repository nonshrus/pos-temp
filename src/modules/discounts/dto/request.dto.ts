import { DiscountType } from '../entities/discount-otp.entity';

export interface CreateDiscountOtpDto {
  warehouse_code: string;
  cashier_no: string;
  blh: string;
  type: DiscountType;
  iprod?: string;
  product_name?: string;
  price?: string;
  qty?: string;
  price_net?: string;
  discount?: string;
}

export interface FindDiscountOtpDto {
  blh: string;
  otp: string;
  type: DiscountType;
  iprod?: string;
  product_name?: string;
  qty?: string;
  price?: string;
  price_net?: string;
  discount?: string;
}
