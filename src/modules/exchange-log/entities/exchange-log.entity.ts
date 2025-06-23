import { Column, Entity, PrimaryColumn } from 'typeorm';
export enum ExchangeLogType {
  EXCHANGE = 'E',
  RETURN = 'R',
}
@Entity('exchange_log')
export class ExchangeLog {
  @PrimaryColumn({ name: 'warehouse' })
  warehouse: string;
  @PrimaryColumn({ name: 'year' })
  year: string;
  @PrimaryColumn({ name: 'month' })
  month: string;
  @PrimaryColumn({ name: 'day' })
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
