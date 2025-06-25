import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('bill_buffet')
export class BillBuffetEntity {
  @PrimaryColumn({ type: 'varchar', length: 3 })
  warehouse: string;

  @PrimaryColumn({ type: 'varchar', length: 20 })
  no: string;

  @PrimaryColumn({ type: 'varchar', length: 2 })
  seq: string;

  @Column({ type: 'int' })
  total_sets: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  set_price: number;

  @Column({ type: 'int' })
  count: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  discount: number;

  @Column({ type: 'char' })
  state: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
