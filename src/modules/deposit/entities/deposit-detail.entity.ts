import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { DepositHeader } from './deposit-header.entity';

@Entity('deposit_detail')
export class DepositDetail {
  @PrimaryGeneratedColumn({ name: 'id' })
  id: number;

  @Column({ name: 'barcode', type: 'varchar', length: 50 })
  barcode: string;

  @Column({ name: 'deposit_no', type: 'varchar', length: 20 })
  deposit_no: string;

  @Column({ name: 'qty', type: 'int' })
  qty: number;

  @Column({ name: 'price', type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'type', type: 'varchar', length: 1 })
  type: string;

  @Column({ name: 'uom', type: 'varchar', length: 10 })
  uom: string;

  @Column({ name: 'discount', type: 'varchar', length: 10, nullable: true })
  discount: string;

  @ManyToOne(() => DepositHeader)
  @JoinColumn({ name: 'deposit_no', referencedColumnName: 'deposit_no' })
  deposit: DepositHeader;
}
