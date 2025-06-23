import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_buffet_header')
export class BuffetHeaderEntity {
  @PrimaryColumn({ type: 'varchar', length: 4 })
  hwmwhs: string;

  @PrimaryColumn({ type: 'varchar', length: 20 })
  hseqno: string;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  hqty: number;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  hprice: number;
}
