import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('bi_detail')
export class BiDetailEntity {
  @PrimaryColumn()
  bid_pid: number; //		bigint		not null  auto_increment,	-- New Increment [PK]
  @Column()
  bih_pid: number; //		bigint		null,				-- Link bi_header [FK]
  // --
  @Column()
  bino: string; //  		varchar (20) 	null,				-- เลขที่ใบ VAT
  @Column()
  iprod: string; //  		varchar (20) 	null,				-- รหัสสินค้า (item)
  @Column()
  biserlno: string; //  		varchar (6) 	null,				-- Line No Sequence ("###")
  // --
  @Column()
  biqty: number; //  		numeric (10,2) null default 0.00,		-- จำนวนขาย
  @Column()
  bipricunit: number; //  		numeric (8,2) 	null default 0.00,		-- ราคาขาย/หน่วยขาย
  @Column()
  bipricdisc: number; //		numeric (8,2)	null default 0.00,		-- ส่วนลด/หน่วยขาย (ส่วนลดเป็นบาท)
  @Column()
  bilineamt: number; //  		numeric (10,2) null default 0.00,		-- มูลค่าสินค้า (biqty * bipricunit)
  // --
  @Column()
  bicstunit: number; //  		numeric (8,2) 	null default 0.00,		-- ต้นทุนเฉลี่ย/หน่วยหลัก
  // --
  @Column()
  untcode: string; //  		varchar (10) 	null,				-- หน่วยนับขาย
  @Column()
  untconv: number; //  		numeric (8,2) 	null default 0.00,		-- อัตราส่วน/หน่วยนับหลัก
  @Column()
  qty: number; //  			numeric (10,2) null default 0.00,		-- จำนวนตามหน่วยนับหลัก (biqty * untconv)
  // -- -------------------------------------------------------------------------------------------------------------------------------------------------------------
  @Column()
  bilinetype: string; //		char(1)		null default 'N',			-- ประเภทรายการขาย
  /*								-- "N"= สินค้าที่ขายปกติ
									-- "B"= สินค้าบุฟเฟต์
									-- "D"= สินค้าลดราคา
									-- "E"= สินค้าแลกซื้อ
									-- "S"= สินค้าชุด/จับคู่
									-- "C"= สินค้ายกเลิก (*** ไม่โอนให้ Odoo ***)
  */
  @Column()
  bidstatus: string; //		char(1)		null default "N",		-- สถานะรายการ (N, C, U)
  @Column()
  bid_link: string; //		char (1)	null default 'N',			-- Status Link To Odoo
}
