import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('partner')
export class Partner {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  partn_id: number;

  @Column({ type: 'varchar', length: 20, nullable: false })
  partn_code: string;

  @Column({ type: 'char', length: 1, nullable: true, default: '1' })
  partn_type: string;

  @Column({ type: 'char', length: 1, nullable: true, default: 'C' })
  partn_group: string;

  @Column({ type: 'varchar', length: 20, nullable: true, default: '-' })
  title_code: string;

  @Column({ type: 'varchar', length: 50, nullable: true, default: '-' })
  partn_fname: string;

  @Column({ type: 'varchar', length: 50, nullable: true, default: '-' })
  partn_lname: string;

  @Column({ type: 'varchar', length: 100, nullable: true, default: '-' })
  partn_pname: string;

  @Column({ type: 'varchar', length: 100, nullable: true, default: '-' })
  partn_addno: string;

  @Column({ type: 'varchar', length: 40, nullable: true, default: '-' })
  partn_alley: string;

  @Column({ type: 'varchar', length: 50, nullable: true, default: '-' })
  partn_street: string;

  @Column({ type: 'varchar', length: 10, nullable: true, default: '-' })
  partn_moo: string;

  @Column({ type: 'varchar', length: 15, nullable: true, default: '00' })
  tmbn_code: string;

  @Column({ type: 'varchar', length: 15, nullable: true, default: '00' })
  ampr_code: string;

  @Column({ type: 'varchar', length: 15, nullable: true, default: '00' })
  prvn_code: string;

  @Column({ type: 'varchar', length: 20, nullable: true, default: '-' })
  partn_telno: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  partn_taxid: string;

  @Column({ type: 'date', nullable: true })
  partn_bthd: Date;

  @Column({ type: 'date', nullable: true })
  partn_startdate: Date;

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true, default: 0.0 })
  partn_cdlimit: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true, default: 0.0 })
  partn_debt_balance: number;

  @Column({ type: 'int', nullable: true, default: 30 })
  partn_cdterm: number;

  @Column({ type: 'int', nullable: true, default: 0 })
  score_aval: number;

  @Column({ type: 'varchar', length: 15, nullable: true })
  owner_code: string;

  @Column({ type: 'date', nullable: true })
  partn_update: Date;

  @Column({ type: 'char', length: 1, nullable: true, default: 'Y' })
  partn_active: string;
}
