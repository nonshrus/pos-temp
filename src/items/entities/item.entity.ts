/*
    iprod			varchar (20)	not  null,		-- [PK] รหัสสินค้า / รหัสBarcode
    idesc			varchar (150)	null,			-- ชื่อสินค้า / รายละเอียดสินค้า

    brncode		varchar (15)	null,			-- [FK] รหัสยี่ห้อสินค้า (item_brand)
    igrcode		varchar (15)	null,			-- [FK] รหัสกลุ่มสินค้า (item_group)
    untcode		varchar (10)	null,			-- [FK] รหัสหน่วยนับ (item_unit)

    iscst		numeric (8,2)	null default  0.00,	-- ต้นทุนมาตรฐาน / หน่วยหลัก
    iacst		numeric (8,2)	null default  0.00,	-- ต้นทุนเฉลี่ย / หน่วยหลัก
    ipunit1		numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (1) - ราคาขายส่ง
    ipunit2		numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (2) - ราคาขายปลีก (พิเศษ)
    ipunit3		numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (3) - ราคาขายปลีก1 (สาขา)
--
    ipunit4		numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (4) - ราคาขายปลีก2 (สาขา)
    ipunit5		numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (5) - ราคาขายปลีก3 (สาขา)
--
    itaxtype		char (1)	null default  'Y',	-- ประเภทคิดภาษี VAT (Y=คิดภาษี VAT, N=ไม่คิดภาษี VAT)
    iupdate		date		null,			-- วันที่ Update
    iactive		char (1)	null default  'Y',	-- สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)
-- -------------------------------------------------------------------------------------------------------------------------------------------------------------
    itaxrte		numeric (6,2)	null default  0.00,	-- อัตราภาษี
    istatus		char (1)	null default  'G',	-- สถานะสินค้า
								-- G = สินค้า
								-- S = บริการ
								-- A = สินทรัพย์
								-- F = สินค้าแจก/แถม ราคาขาย = 0.00
*/

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'item' })
export class ItemEntity {
  @PrimaryColumn()
  iprod: string; //			varchar (20)	not  null,		-- [PK] รหัสสินค้า / รหัสBarcode
  @Column()
  idesc: string; //			varchar (150)	null,			-- ชื่อสินค้า / รายละเอียดสินค้า
  @Column()
  brncode: string; //		varchar (15)	null,			-- [FK] รหัสยี่ห้อสินค้า (item_brand)
  @Column()
  igrcode: string; //		varchar (15)	null,			-- [FK] รหัสกลุ่มสินค้า (item_group)
  @Column()
  untcode: string; //		varchar (10)	null,			-- [FK] รหัสหน่วยนับ (item_unit)

  @Column()
  iscst: number; //			numeric (8,2)	null default  0.00,	-- ต้นทุนมาตรฐาน / หน่วยหลัก
  @Column()
  iacst: number; //			numeric (8,2)	null default  0.00,	-- ต้นทุนเฉลี่ย / หน่วยหลัก
  @Column()
  ipunit1: number; //		numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (1) - ราคาขายส่ง
  @Column()
  ipunit2: number; //		numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (2) - ราคาขายปลีก (พิเศษ)
  @Column()
  ipunit3: number; //		numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (3) - ราคาขายปลีก1 (สาขา)

  @Column()
  ipunit4: number; //	    numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (4) - ราคาขายปลีก2 (สาขา)
  @Column()
  ipunit5: number; //		numeric (8,2)	null default  0.00,	-- ราคาขาย / หน่วย (5) - ราคาขายปลีก3 (สาขา)

  @Column()
  itaxtype: string; //		char (1)	null default  'Y',	-- ประเภทคิดภาษี VAT (Y=คิดภาษี VAT, N=ไม่คิดภาษี VAT)
  @Column()
  iupdate: string; //		date		null,			-- วันที่ Update
  @Column()
  iactive: string; //		char (1)	null default  'Y',	-- สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)

  @Column()
  itaxrte: number; //		numeric (6,2)	null default  0.00,	-- อัตราภาษี
  @Column()
  istatus: string; //		char (1)	null default  'G',	-- สถานะสินค้า
  /*								-- G = สินค้า
								-- S = บริการ
								-- A = สินทรัพย์
								-- F = สินค้าแจก/แถม ราคาขาย = 0.00
*/
}
