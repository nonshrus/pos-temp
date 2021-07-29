/*
สินค้าชุด/จับคู่
*/

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_set')
export class ItemSetEntity {
  @PrimaryColumn()
  setwhs: string; //		varchar (4)	not  null,		-- [PK] รหัสคลัง
  @PrimaryColumn()
  setid: string; //		varchar (15)	not  null,		-- [PK] รหัสสินค้าชุด/จับคู่ (Set)
  @PrimaryColumn()
  setprod: string; //		varchar (20)	not  null,		-- [PK] รหัสสินค้า [FK]
  @Column({ default: 0.0 })
  setprice: number; //		numeric (8,2)	null  default 0.00,	-- ราคาสินค้าตามรหัสสินค้า
  @Column({ default: 0.0 })
  setqty: number; //		numeric (8,2)	null  default 0.00,	-- จำนวนสินค้าตามรหัสสินค้า
  @Column({ default: 0.0 })
  settotprice: number; //	numeric (8,2)	null  default 0.00,	-- ราคาสินค้าชุด (Set Price)
}
