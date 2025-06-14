import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';
import { ItemBarcodeEntity } from './item-barcode.entity';
import { ItemBrandEntity } from './item-brand.entity';
import { ItemGroupEntity } from '../../item-groups/entities/item-group.entity';
import { ItemUnitEntity } from './item-unit.entity';
import { ItemCnsupEntity } from './item-cnsup.entity';

export class ItemUnit {
  untcode: string;
  untdesc: string;
}

@Entity({ name: 'item' })
export class ItemEntity {
  @PrimaryColumn()
  iprod: string; //			varchar (20)	not  null,		-- [PK] รหัสสินค้า / รหัสBarcode
  @Column()
  idesc?: string; //			varchar (150)	null,			-- ชื่อสินค้า / รายละเอียดสินค้า
  @Column()
  brncode?: string; //		varchar (15)	null,			-- [FK] รหัสยี่ห้อสินค้า (item_brand)
  @Column()
  igrcode?: string; //		varchar (15)	null,			-- [FK] รหัสกลุ่มสินค้า (item_group)
  @Column()
  untcode?: string; //		varchar (10)	null,			-- [FK] รหัสหน่วยนับ (item_unit)
  @Column()
  cncode?: string; //		varchar (5)	null,			-- [FK] รหัส cnsup (item_cnsup)

  @Column()
  iscst?: number; //			numeric (8,2)	null default  0.00,	-- ต้นทุนมาตรฐาน / หน่วยหลัก
  @Column()
  iacst?: number; //			numeric (8,2)	null default  0.00,	-- ต้นทุนเฉลี่ย / หน่วยหลัก
  @Column()
  ipunit1?: number; //		numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (1) - ราคาขายส่ง
  @Column()
  ipunit2?: number; //		numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (2) - ราคาขายปลีก (พิเศษ)
  @Column()
  ipunit3?: number; //		numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (3) - ราคาขายปลีก1 (สาขา)

  @Column()
  ipunit4?: number; //	    numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (4) - ราคาขายปลีก2 (สาขา)
  @Column()
  ipunit5?: number; //		numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (5) - ราคาขายปลีก3 (สาขา)

  @Column()
  itaxtype?: string; //		char (1)	null default  'Y',	-- ประเภทคิดภาษี VAT (Y=คิดภาษี VAT, N=ไม่คิดภาษี VAT)
  @Column()
  iupdate?: string; //		date		null,			-- วันที่ Update
  @Column()
  iactive?: string; //
  @Column()
  isdecimalqty?: string; //		char (1)	null default  'N',	-- ขายหน่วยทศนิยมได้ ('Y'=ได้, 'N'=ไม่ได้)

  @Column()
  itaxrte?: number; //		numeric (6,2)	null default  0.00,	-- อัตราภาษี
  @Column()
  istatus?: string; //		char (1)	null default  'G',	-- สถานะสินค้า
  /*								-- G = สินค้า
								-- S = บริการ
								-- A = สินทรัพย์
								-- F = สินค้าแจก/แถม ราคาขาย = 0.00
*/

  @ManyToOne((type) => ItemCnsupEntity)
  @JoinColumn({ name: 'cncode' })
  cnsup?: ItemCnsupEntity;

  @ManyToOne((type) => ItemUnitEntity)
  @JoinColumn({ name: 'untcode' })
  unit?: ItemUnitEntity;

  @ManyToOne((type) => ItemBrandEntity)
  @JoinColumn({ name: 'brncode' })
  brand?: ItemUnitEntity;

  @ManyToOne((type) => ItemGroupEntity)
  @JoinColumn({ name: 'igrcode' })
  group?: ItemGroupEntity;

  @OneToMany((type) => ItemBarcodeEntity, (itemBarcode) => itemBarcode.item)
  @JoinColumn({ name: 'iprod', referencedColumnName: 'parcode' })
  multi_barcode?: ItemBarcodeEntity[];

  @ManyToOne((type) => ItemBarcodeEntity)
  @JoinColumn({ name: 'iprod', referencedColumnName: 'parcode' })
  item_barcode?: ItemBarcodeEntity;
}
