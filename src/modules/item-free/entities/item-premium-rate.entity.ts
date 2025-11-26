import { Entity, Column, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ItemPremium } from './item-premium.entity';

@Entity('item_premium_rate')
export class ItemPremiumRate {
  @PrimaryColumn({ type: 'varchar', length: 4, comment: 'รหัสคลัง', name: 'pwhs' })
  warehouseCode: string;

  @PrimaryColumn({ type: 'varchar', length: 2, comment: 'รหัสโปรโมชั่น', name: 'pprono' })
  seq: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0.0,
    nullable: true,
    comment: 'มูลค่าการขายขั้นต่ำ (>=)',
    name: 'pfamt',
  })
  priceStart: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0.0,
    nullable: true,
    comment: 'มูลค่าการขายขั้นสูง (<=)',
    name: 'ptamt',
  })
  priceEnd: number;

  @ManyToOne(() => ItemPremium, (premium) => premium.rates)
  @JoinColumn([
    { name: 'pwhs', referencedColumnName: 'warehouseCode' },
    { name: 'pprono', referencedColumnName: 'seq' },
  ])
  itemPremium: ItemPremium;
}
