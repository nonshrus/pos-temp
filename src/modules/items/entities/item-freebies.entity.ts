/*
  สินค้า Promotion ซื้อ x แถม x or ซื้อ x แถม y
*/

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_freebies')
export class ItemFreebiesEntity {
  @PrimaryColumn({ name: 'ifwhs', type: 'varchar', length: 4 })
  warehouse: string; //		varchar (4)	not  null,		-- [PK] รหัสคลัง
  @PrimaryColumn({ name: 'ifsalecode', type: 'varchar', length: 20 })
  sale_sku: string; //		varchar (20)	not  null,		-- [PK] รหัสสินค้าขาย
  @PrimaryColumn({ name: 'iffreecode', type: 'varchar', length: 20 })
  free_sku: string; //	varchar (20)	null,	-- รหัสสินค้าแลก
  @Column({ name: 'ifsaleqty', default: '1' })
  sale_qty: number; //	int(11)	null  default 1,	-- จำนวนสินค้าขาย
  @Column({ name: 'iffreeqty', default: '1' })
  free_qty: number; //	int(11)	null  default 1,	-- จำนวนสินค้าแลก
}
