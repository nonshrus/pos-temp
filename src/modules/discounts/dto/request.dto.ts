import { DiscountType } from '../entities/discount-otp.entity';

export interface CreateDiscountOtpDto {
  warehouse_code: string;
  cashier_no: string;
  blh: string;
  type: DiscountType;
  iprod?: string;
}

export interface FindDiscountOtpDto {
  blh: string;
  otp: string;
  type: DiscountType;
  iprod?: string;
}
