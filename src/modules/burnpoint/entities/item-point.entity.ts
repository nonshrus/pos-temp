import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_point')
export class ItemPoint {
  @PrimaryColumn({ name: 'barcode', type: 'varchar', length: 50 })
  barcode: string;

  @PrimaryColumn({ name: 'warehouse_code', type: 'varchar', length: 3 })
  warehouse_code: string;

  @Column({
    name: 'item_point',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
  })
  item_point: number;

  @Column({ name: 'item_state', type: 'varchar', length: 1, nullable: false })
  item_state: string;

  @Column({ name: 'start_date', type: 'date', nullable: true })
  start_date: Date;

  @Column({ name: 'end_date', type: 'date', nullable: true })
  end_date: Date;

  @Column({ name: 'created_by', type: 'varchar', length: 50, nullable: true })
  created_by: string;

  @Column({
    name: 'created_date',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  created_date?: Date;
}
