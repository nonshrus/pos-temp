import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_buffet_detail')
export class BuffetDetailEntity {
  @PrimaryColumn({ type: 'varchar', length: 4 })
  bwmwhs: string;

  @PrimaryColumn({ type: 'varchar', length: 4 })
  bseqno: string;

  @PrimaryColumn({ type: 'varchar', length: 20 })
  bbarcpde: string;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  bacst: number;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  bpunit3: number;
}
