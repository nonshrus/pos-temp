import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_buffet_header')
export class BuffetHeaderEntity {
  @PrimaryColumn({ type: 'varchar', length: 4 })
  hwmwhs: string;

  @PrimaryColumn({ type: 'varchar', length: 4 })
  hseqno: string;

  @Column({ type: 'varchar', length: 100 })
  hproname: string;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  hqty: number;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  hprice: number;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  hprocostunit: number;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  hpropriceunit: number;
}
