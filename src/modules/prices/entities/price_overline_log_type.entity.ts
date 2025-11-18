import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('price_overline_log_type')
export class PriceOverlineLogType {
  @PrimaryColumn({ type: 'varchar', length: 2 })
  type: string;
  @Column({ type: 'varchar', length: 255 })
  description: string;
}
