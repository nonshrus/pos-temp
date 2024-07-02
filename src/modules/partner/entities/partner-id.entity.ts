import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('partner_id')
export class PartnerId {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  pcode: string;

  @Column({ type: 'char', length: 1, nullable: true, default: 'Y' })
  pactive: string;

  @Column({ type: 'bigint', unsigned: true, nullable: false })
  pid: number;
}
