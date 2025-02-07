/*
  item_line_discount ;	  -- แฟ้มข้อมูล ตารางส่วนลดสินค้ารายตัว (Item Line Discount)

*/

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_line_discount')
export class ItemLineDiscountEntity {
  @PrimaryColumn()
  ldwhs: string; //		varchar (4)	not  null,			-- [PK] รหัสคลัง
  @PrimaryColumn()
  ldgroup: string; //		char (1)		not  null,			-- [PK] รหัสกลุ่มสินค้าลดราคา
  @Column({ default: '-' })
  lddesc: string; //		varchar (30)	null  default '-',		-- รายละเอียดกลุ่มการลดสินค้า
  @Column({ default: 'C' })
  ldstatus: string; //		char (1)		null  default 'C',		-- สภานะการลดราคา (O=Open, C=Close)
  @Column({ default: 'P' })
  lddistype: string; //	char (1)		null  default 'P',		-- ประเภทการลดราคา (P=Percent, B=Baht)
  @Column({ default: 0.0 })
  ldamt: number; //		numeric (6,2)	null  default 0.00,		-- มูลค่าการลดสินค้า/หน่วย (บาท-ปัดเศษสตางค์)
  @Column({ default: 0.0 })
  ldamtused?: number;
  @Column({ default: 0.0 })
  ldcreditlimit: number; //	numeric (10,2)	null  default 0.00,		-- วงเงินเครดิตตามคลัง/เดือน
  @Column({ default: '00:00:00' })
  ldupdatetime: string; //	time		null  default '00:00:00',	-- เวลาในการปรับปรุง (uplink to server)
}
