/*
  สินค้า Promotion แลกซื้อ (Exchange)
*/

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_exchange')
export class ItemExchangeEntity {
  @PrimaryColumn()
  iewhs: string; //		varchar (4)	not  null,		-- [PK] รหัสคลัง
  @PrimaryColumn()
  ieiprod: string; //		varchar (20)	not  null,		-- [PK] รหัสสินค้า Promotion [FK]
  @Column({ default: '0.00' })
  iepricunit: number; //	numeric (8,2)	null  default 0.00,	-- ราคาขาย Promotion/หน่วย
}
