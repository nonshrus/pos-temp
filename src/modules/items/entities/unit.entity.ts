/*
unit ;	-- แฟ้มข้อมูล หน่วยนับขนาน (Multi Unit)
*/

import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { ItemUnitEntity } from './item-unit.entity';
import { ItemEntity } from './item.entity';

@Entity('unit')
export class UnitEntity {
  @PrimaryColumn()
  iprod: string; //		varchar(20)	not null,		-- [PK] รหัสสินค้า (item)
  @PrimaryColumn()
  untcode: string; //		varchar(10)	not null,		-- [PK] รหัสหน่วยนับ (item_unit)
  @Column()
  untbase: string; //		varchar(10)	null,		-- รหัสหน่วยหลัก (item_unit)
  @Column({ default: 0.0 })
  unitconv: number; //	numeric(6,2)	null default 0.00,	-- อัตราส่วน/หน่วยหลัก
  @Column()
  unitseq: number; //		integer		null,		-- ลำดับรายการ
  @Column({ default: 0.0 })
  unitp1: number; //		numeric(10,2)	null default 0.00,	-- ราคาขายส่ง
  @Column({ default: 0.0 })
  unitp2: number; //		numeric(10,2)	null default 0.00,	-- ราคาขายปลีกพิเศษ
  @Column({ default: 0.0 })
  unitp3: number; //		numeric(10,2)	null default 0.00,	-- ราคาขายปลีก3

  @Column()
  unitupdate: string; //	date		null,		-- วันที่ update
  @Column({ default: 'Y' })
  unitactive: string; //	char(1)		null default 'Y',	-- สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)

  @Column({ default: 0.0 })
  unitp4: number; //		numeric(10,2)	null default 0.00,	-- [NEW]ราคาขายปลีก4
  @Column({ default: 0.0 })
  unitp5: number; //		numeric(10,2)	null default 0.00,	-- [NEW]ราคาขายปลีก5
  @Column({ default: 0.0 })
  unitp6: number; //		numeric(10,2)	null default 0.00,	-- [NEW]ราคาขายสมาชิก

  @ManyToOne((type) => ItemUnitEntity)
  @JoinColumn({ name: 'untcode', referencedColumnName: 'untcode' })
  unit_info?: ItemUnitEntity;

  @ManyToOne((type) => ItemUnitEntity)
  @JoinColumn({ name: 'untbase', referencedColumnName: 'untcode' })
  unit_info_main?: ItemUnitEntity;

  @ManyToOne((type) => ItemEntity)
  @JoinColumn({ name: 'iprod', referencedColumnName: 'iprod' })
  product?: ItemEntity;
}
