/*
    parcode 		varchar (20)	not null,		-- [PK] รหัสสินค้า (Parent Code/Item Code)
    barcode 		varchar (20)	not null,		-- [PK] รหัสแท่งสินค้า (Barcode)
    barupdate		date		null,			-- วันที่ Update
    baractive		char (1)	null default 'Y',		-- สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)
*/

import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { ItemEntity } from './item.entity';

@Entity({ name: 'item_barcode' })
export class ItemBarcodeEntity {
  @PrimaryColumn()
  parcode: string; //   varchar (20)	not null,		-- [PK] รหัสสินค้า (Parent Code/Item Code)
  @PrimaryColumn()
  barcode: string; //   varchar (20)	not null,		-- [PK] รหัสแท่งสินค้า (Barcode)
  @Column({ type: 'date' })
  barupdate: string; //	date		null,			-- วันที่ Update
  @Column()
  baractive: string; //	char (1)	null default 'Y',		-- สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)

  @ManyToOne((type) => ItemBarcodeEntity, (itemBarcode) => itemBarcode.childs)
  @JoinColumn({ name: 'parcode' })
  parent?: ItemBarcodeEntity;

  @OneToMany((type) => ItemBarcodeEntity, (itemBarcode) => itemBarcode.parent)
  @JoinColumn({ name: 'parcode' })
  childs?: ItemBarcodeEntity[];

  @ManyToOne((type) => ItemEntity, (item) => item.multi_barcode)
  @JoinColumn({ name: 'parcode', referencedColumnName: 'iprod' })
  item?: ItemEntity;

  // @ManyToOne((type) => ItemEntity)
  // @JoinColumn({ name: 'barcode', referencedColumnName: 'iprod' })
  // item_sub?: ItemEntity;

  // @OneToMany(
  //   (type) => ItemBarcodeEntity,
  //   (itemBarcode) => itemBarcode.item_child,
  // )
  // @JoinColumn({ name: 'parcode' })
  // item_childs?: ItemBarcodeEntity[];
}
