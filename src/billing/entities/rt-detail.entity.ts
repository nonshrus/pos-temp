import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('rt_detail')
export class RtDetailEntity {
  @PrimaryColumn()
  rtd_pid: number; //		bigint		not null  auto_increment,	-- New Increment [PK]
  @Column()
  rth_pid: number; //		bigint		null,				-- Link rt_header [FK]

  @Column()
  rtno: string; //  			varchar (20) 	null,				-- เลขที่ใบรับคืน
  @Column()
  iprod: string; //  		varchar (20) 	null,				-- รหัสสินค้า (item)
  @Column()
  rtserlno: string; //  		varchar (6) 	null,				-- Line No Sequence ("###")

  @Column()
  rtqty: number; //  		numeric (10,2) null default 0.00,		-- จำนวนรับคืน ตามหน่วยขาย
  @Column()
  rtpricunit: number; //  		numeric (8,2) 	null default 0.00,		-- ราคาขาย/หน่วยขาย
  @Column()
  rtpricdisc: number; //		numeric (8,2)	null default 0.00,		-- ส่วนลด/หน่วยขาย (ส่วนลดเป็นบาท)
  @Column()
  rtlineamt: number; //  		numeric (10,2) null default 0.00,		-- มูลค่าสินค้า (rtqty * rtpricunit)

  @Column()
  rtcstunit: number; //  		numeric (8,2) 	null default 0.00,		-- ต้นทุนเฉลี่ย/หน่วยหลัก

  @Column()
  untcode: string; //  		varchar (10) 	null,				-- หน่วยนับขาย
  @Column()
  untconv: number; //  		numeric (8,2) 	null default 0.00,		-- อัตราส่วน/หน่วยนับหลัก
  @Column()
  qty: number; //  			numeric (10,2) null default 0.00,		-- จำนวนตามหน่วยนับหลัก (rtqty * untconv)

  @Column()
  rtlinetype: string; //		char (1)	null default 'N',			-- ประเภทรายการขาย
  /*                 -- "N"= สินค้าที่ขายปกติ
                 -- "B"= สินค้าบุฟเฟต์
                 -- "D"= สินค้าลดราคา
                 -- "E"= สินค้าแลกซื้อ
                 -- "S"= สินค้าชุด/จับคู่
                 -- "C"= สินค้ายกเลิก (*** ไม่โอนให้ Odoo ***)
  */
  @Column()
  rtdstatus: string; //		char(1)		null default "N",		-- สถานะรายการ (N, C, U)
  @Column()
  rtd_link: string; //		char (1)	null default 'N',			-- Status Link To Odoo
}
