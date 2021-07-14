/*
    parcode 		varchar (20)	not null,		-- [PK] รหัสสินค้า (Parent Code/Item Code)
    barcode 		varchar (20)	not null,		-- [PK] รหัสแท่งสินค้า (Barcode)
    barupdate		date		null,			-- วันที่ Update
    baractive		char (1)	null default 'Y',		-- สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)
*/

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'item_barcode' })
export class ItemBarcodeEntity {
  @PrimaryColumn()
  parcode: string; //   varchar (20)	not null,		-- [PK] รหัสสินค้า (Parent Code/Item Code)
  @Column()
  barcode: string; //   varchar (20)	not null,		-- [PK] รหัสแท่งสินค้า (Barcode)
  @Column({ type: 'date' })
  barupdate: Date; //	date		null,			-- วันที่ Update
  @Column()
  baractive: string; //	char (1)	null default 'Y',		-- สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)
}
