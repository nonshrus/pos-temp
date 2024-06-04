import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

// TODO: experimental member entity for next version member

export enum DiscountType {
  P = 'P',
  F5 = 'F5',
}

@Entity('discount_otp')
export class DiscountOtpEntity {
  @PrimaryColumn({ name: 'blh' })
  blh: string;
  @PrimaryColumn({ name: 'otp' })
  otp: string;
  @Column({ name: 'blh_iprod' })
  blh_iprod: string;
  @Column({ name: 'type', default: 'P' })
  type: DiscountType;
  @Column({ name: 'discount_desc' })
  discount_desc: string;
  // @Column({ name: 'product_name' })
  // product_name: string;
  // @Column({ name: 'qty' })
  // qty: string;
  // @Column({ name: 'price' })
  // price: string;
  // @Column({ name: 'price_net' })
  // price_net: string;
  // @Column({ name: 'discount' })
  // discount: string;
  @Column({ name: 'cashier_no' })
  cashier_no: string;
  @Column({ type: 'timestamp' })
  created_at: Date;
}
