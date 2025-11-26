import { Entity, Column, PrimaryColumn, OneToMany } from 'typeorm';
import { ItemPremiumRate } from './item-premium-rate.entity';

@Entity('item_premium')
export class ItemPremium {
  @PrimaryColumn({ type: 'varchar', length: 4, name: 'piwhs' })
  warehouseCode: string; // รหัสคลัง

  @PrimaryColumn({ type: 'varchar', length: 2, name: 'piprono' })
  seq: string; // รหัสโปรโมชั่น

  @PrimaryColumn({ type: 'varchar', length: 20, name: 'pibarcode' })
  barcode: string; // รหัสบาร์โค้ดสินค้า

  @Column({ type: 'decimal', precision: 8, scale: 2, default: 1.0, nullable: true, name: 'piqty' })
  qty: number; // มูลค่าจำนวน

  @OneToMany(() => ItemPremiumRate, (rate) => rate.itemPremium)
  rates: ItemPremiumRate[];
}
