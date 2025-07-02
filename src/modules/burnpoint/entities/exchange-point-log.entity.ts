import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('exchange_point_log')
export class ExchangePointLog {
  @PrimaryGeneratedColumn({ name: 'id' })
  id: number;

  @Column({ name: 'exchange_date', type: 'datetime' })
  exchange_date: Date;

  @Column({ name: 'warehouse_no' })
  warehouse_no: string;

  @Column({ name: 'customer_no' })
  customer_no: string;

  @Column({ name: 'customer_name' })
  customer_name: string;

  @Column({ name: 'cashier_code' })
  cashier_code: string;

  @Column({ name: 'cashier_name' })
  cashier_name: string;

  @Column({ name: 'barcode' })
  barcode: string;

  @Column({ name: 'name' })
  name: string;

  @Column({ name: 'point_used', type: 'int' })
  point_used: number;

  @Column({ name: 'uom' })
  uom: string;
}
