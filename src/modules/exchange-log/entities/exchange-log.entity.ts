import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
export enum ExchangeLogType {
  EXCHANGE = 'E',
  RETURN = 'R',
}
@Entity('exchange_log')
export class ExchangeLog {
  @PrimaryGeneratedColumn({ name: 'id' })
  id: number;
  @Column({ name: 'warehouse' })
  warehouse: string;
  @Column({ name: 'year' })
  year: string;
  @Column({ name: 'month' })
  month: string;
  @Column({ name: 'day' })
  day: string;
  @Column({ name: 'cashier_no' })
  cashier_no: string;
  @Column({ name: 'amount' })
  amount: number;
  @Column({ name: 'user_id' })
  user_id: string;
  @Column({ name: 'pick_by' })
  pick_by: string;
  @Column({ name: 'pick_at', type: 'timestamp' })
  pick_at: Date;
  @Column({ name: 'type', default: ExchangeLogType.EXCHANGE })
  type: ExchangeLogType;
}
