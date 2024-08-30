import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('item_syn_price_1_16_month')
export class ItemSynPrice116Month {
  @PrimaryColumn({ name: 'siprod', type: 'varchar', length: 20 })
  barcode: string; // `siprod` varchar(20) NOT NULL PRIMARY KEY

  @Column({ name: 'supdate', type: 'datetime' })
  last_update: Date; // `supdate` datetime DEFAULT NULL

  @Column({ name: 'sipunit3', type: 'decimal', precision: 8, scale: 2 })
  unit_price: number; // `sipunit3` decimal(8,2) DEFAULT '0.00'

  @Column({ name: 'status', type: 'char', length: 1 })
  status: string; // `status` char(1) DEFAULT 'N'
}
