import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// create price_overline_log
@Entity('price_overline_log')
export class PriceOverlineLog {
  @PrimaryGeneratedColumn()
  id: number;
  @Column({ type: 'varchar', length: 20 })
  bill_no: string;
  @Column({ type: 'varchar', length: 30 })
  barcode: string;
  @Column({ type: 'int' })
  normal_price: number;
  @Column({ type: 'int' })
  reduce_price: number;
  @Column({ type: 'varchar', length: 2 })
  type: string;
  @Column({ type: 'varchar', length: 255 })
  reason: string;
  @Column({ type: 'varchar', length: 10 })
  username: string;
  @Column({ type: 'varchar', length: 3 })
  warehouse: string;
  @Column({ type: 'datetime' })
  create_at: string;
  @Column({ type: 'datetime' })
  update_at: string;
}
