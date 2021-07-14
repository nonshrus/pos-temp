import { Column, Entity, PrimaryColumn } from 'typeorm';

/*

    bld_pid		bigint		not null  auto_increment,	-- New Increment [PK]
    blh_pid		bigint		null,				-- Link bl_header [FK]
    --
    sono			varchar(20)	null,				-- เลขที่บิลขาย (index)
    iprod			varchar(20)	null,				-- รหัสสินค้า (แฟ้มข้อมูลสินค้า - item) (index)
    soserlno		varchar(6)	null,				-- Sequence Line No ("###") (index)
    --
    soqty			numeric(10,2)	null default 0.00,		-- จำนวนขาย (หน่วนขาย)
    sopricunit		numeric(8,2)	null default 0.00,		-- ราคาขาย/หน่วยขาย
    sopricdisc		numeric(8,2)	null default 0.00,		-- ส่วนลด/หน่วยขาย
    solineamt		numeric(10,2)	null default 0.00,		-- มูลค่าสินค้า (soqty * sopricunit)
    --
    socstunit		numeric(8,2)	null default 0.00,		-- ต้นทุนเฉลี่ย/หน่วยหลัก
    --
    untcode		varchar(10)	null,				-- หน่วยนับขาย
    untconv		numeric(8,2)	null default 0.00,		-- อัตราส่วน/หน่วยนับหลัก
    qty			numeric(10,2)	null default 0.00,		-- จำนวนตามหน่วยนับหลัก (soqty * untconv)
    soretflag		char(1)		null default 'N',			-- สถานะการรับคืน (Y=รับคืนสินค้าแล้ว, N=ยังไม่มีการรับคืน)
    retqty		numeric(10,2)	null default 0.00,		-- จำนวนที่รับคืนตามหน่วยหน่วนขาย
    -- -------------------------------------------------------------------------------------------------------------------------------------------------------------
    solinetype		char(1)		null default 'N',			-- ประเภทรายการขาย
                                        -- "N"= สินค้าที่ขายปกติ
                                        -- "B"= สินค้าบุฟเฟต์
                                        -- "D"= สินค้าลดราคา
                                        -- "E"= สินค้าแลกซื้อ
                                        -- "S"= สินค้าชุด/จับคู่
                                        -- "C"= สินค้ายกเลิก  (*** ไม่โอนให้ Odoo ***)

    soinserttime		time		null default "00:00:00",	-- เวลาที่เพิ่มรายการ (hh:mm:ss)
    socanceltime	time		null default "00:00:00",	-- เวลาที่ยกเลิกรายการ (hh:mm:ss)
    bldstatus		char(1)		null default "N",		-- สถานะรายการ (N, C, U)
    bld_link		char(1)		null default 'N',			-- Status Link To Odoo

*/
@Entity('bl_detail')
export class BlDetailEntity {
  @PrimaryColumn()
  bld_pid: number; //		bigint		not null  auto_increment,	-- New Increment [PK]
  @Column()
  blh_pid: number; //			bigint		null,				-- Link bl_header [FK]

  @Column()
  sono: string; //			varchar(20)	null,				-- เลขที่บิลขาย (index)
  @Column()
  iprod: string; //			varchar(20)	null,				-- รหัสสินค้า (แฟ้มข้อมูลสินค้า - item) (index)
  @Column()
  soserlno: string; //		varchar(6)	null,				-- Sequence Line No ("###") (index)

  @Column()
  soqty: number; //			numeric(10,2)	null default 0.00,		-- จำนวนขาย (หน่วนขาย)
  @Column()
  sopricunit: number; //		numeric(8,2)	null default 0.00,		-- ราคาขาย/หน่วยขาย
  @Column()
  sopricdisc: number; //		numeric(8,2)	null default 0.00,		-- ส่วนลด/หน่วยขาย
  @Column()
  solineamt: number; //		numeric(10,2)	null default 0.00,		-- มูลค่าสินค้า (soqty * sopricunit)

  @Column()
  socstunit: number; //		numeric(8,2)	null default 0.00,		-- ต้นทุนเฉลี่ย/หน่วยหลัก

  @Column()
  untcode: string; //			varchar(10)	null,				-- หน่วยนับขาย
  @Column()
  untconv: number; //		numeric(8,2)	null default 0.00,		-- อัตราส่วน/หน่วยนับหลัก
  @Column()
  qty: number; //			numeric(10,2)	null default 0.00,		-- จำนวนตามหน่วยนับหลัก (soqty * untconv)
  @Column()
  soretflag: string; //		char(1)		null default 'N',			-- สถานะการรับคืน (Y=รับคืนสินค้าแล้ว, N=ยังไม่มีการรับคืน)
  @Column()
  retqty: number; //		numeric(10,2)	null default 0.00,		-- จำนวนที่รับคืนตามหน่วยหน่วนขาย

  @Column()
  solinetype: string; //		char(1)		null default 'N',			-- ประเภทรายการขาย
  /*                                     -- "N"= สินค้าที่ขายปกติ
                                     -- "B"= สินค้าบุฟเฟต์
                                     -- "D"= สินค้าลดราคา
                                     -- "E"= สินค้าแลกซื้อ
                                     -- "S"= สินค้าชุด/จับคู่
                                     -- "C"= สินค้ายกเลิก  (*** ไม่โอนให้ Odoo ***)
*/
  @Column()
  soinserttime: string; //		time		null default "00:00:00",	-- เวลาที่เพิ่มรายการ (hh:mm:ss)
  @Column()
  socanceltime: string; //	time		null default "00:00:00",	-- เวลาที่ยกเลิกรายการ (hh:mm:ss)
  @Column()
  bldstatus: string; //		char(1)		null default "N",		-- สถานะรายการ (N, C, U)
  @Column()
  bld_link: string; //		char(1)		null default 'N',			-- Status Link To Odoo
}
