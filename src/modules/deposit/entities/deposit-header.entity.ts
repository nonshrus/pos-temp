import { Column, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { DepositDetail } from './deposit-detail.entity';

@Entity('deposit_header')
export class DepositHeader {
  @PrimaryColumn({ name: 'deposit_no', type: 'varchar', length: 20 })
  deposit_no: string;

  @Column({ name: 'warehouse_no', type: 'varchar', length: 3 })
  warehouse_no: string;

  @Column({ name: 'customer_no', type: 'varchar', length: 20 })
  customer_no: string;

  @Column({ name: 'customer_name', type: 'varchar', length: 100 })
  customer_name: string;

  @Column({ name: 'total_amount', type: 'decimal', precision: 10, scale: 2 })
  total_amount: number;

  @Column({ name: 'current_amount', type: 'decimal', precision: 10, scale: 2 })
  current_amount: number;

  @Column({ name: 'deposit_total', type: 'decimal', precision: 10, scale: 2 })
  deposit_total: number;

  @Column({ name: 'deposit_date', type: 'datetime' })
  deposit_date: Date;

  @Column({ name: 'deposit_payment_method', type: 'varchar', length: 50 })
  deposit_payment_method: string;

  @Column({ name: 'after_deposit_date', type: 'datetime' })
  after_deposit_date: Date;

  @Column({ name: 'after_deposit_total', type: 'decimal', precision: 10, scale: 2 })
  after_deposit_total: number;

  @Column({ name: 'after_deposit_payment_method', type: 'varchar', length: 50 })
  after_deposit_payment_method: string;

  @Column({ name: 'deposit_state', type: 'varchar', length: 1 })
  deposit_state: string;

  @Column({ name: 'created_by', type: 'varchar', length: 50 })
  created_by: string;

  @Column({ name: 'created_at', type: 'datetime' })
  created_at: Date;

  @Column({ name: 'updated_at', type: 'datetime' })
  updated_at: Date;

  @OneToMany(() => DepositDetail, (detail) => detail.deposit)
  items: DepositDetail[];
}
