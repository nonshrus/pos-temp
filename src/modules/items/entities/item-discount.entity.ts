import { Column, Entity, PrimaryColumn } from 'typeorm';

// สินค้าลดราคา

@Entity('item_discount')
export class ItemDiscountEntity {
  @PrimaryColumn()
  idwhs: string; //		varchar (4)	not null,		-- [PK] รหัสคลัง
  @PrimaryColumn()
  idprod: string; //	varchar (20)	not null,		-- [PK] รหัสสินค้า
  @PrimaryColumn()
  idseq: string; //	char(2)		not null,		-- [PK] ลำดับที่
  @Column()
  idfqty: number; //		int		null default 0,	-- จากจำนวน
  @Column()
  idtqty: number; //	int		null default 0,	-- ถึงจำนวน
  @Column()
  idprice: number; //	numeric(8,2)	null default 0.00,	-- ราคาสินค้า
  @Column()
  tblactive: string; // date		null,		-- Update Date
}
