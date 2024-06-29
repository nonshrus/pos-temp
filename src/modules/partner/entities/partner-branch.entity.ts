import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Partner } from './partner.entity';

@Entity('partner_branch')
export class PartnerBranch {
  @PrimaryColumn({ type: 'bigint', unsigned: true })
  partn_id: number;

  @PrimaryColumn({ type: 'varchar', length: 10 })
  partn_brn_id: string;

  @Column({ type: 'char', length: 1, nullable: true, default: 'I' })
  partn_brn_type: string;

  @Column({ type: 'varchar', length: 80, nullable: true, default: '-' })
  partn_brn_name: string;

  @Column({ type: 'varchar', length: 100, nullable: true, default: '-' })
  partn_brn_addno: string;

  @Column({ type: 'varchar', length: 40, nullable: true, default: '-' })
  partn_brn_alley: string;

  @Column({ type: 'varchar', length: 50, nullable: true, default: '-' })
  partn_brn_street: string;

  @Column({ type: 'varchar', length: 10, nullable: true, default: '-' })
  partn_brn_moo: string;

  @Column({ type: 'varchar', length: 15, nullable: true, default: '00' })
  tmbn_code: string;

  @Column({ type: 'varchar', length: 15, nullable: true, default: '00' })
  ampr_code: string;

  @Column({ type: 'varchar', length: 15, nullable: true, default: '00' })
  prvn_code: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  partn_brn_telno: string;

  @Column({ type: 'date', nullable: true })
  partn_brn_update: Date;

  @Column({ type: 'char', length: 1, nullable: true, default: 'Y' })
  partn_brn_active: string;

  @ManyToOne(() => Partner)
  @JoinColumn({ name: 'partn_id' })
  partner: Partner;
}
