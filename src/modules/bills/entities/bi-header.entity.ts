import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('bi_header')
export class BiHeaderEntity {
  @PrimaryColumn()
  bih_pid: number; //		bigint		not null  auto_increment,	-- New Increment [PK]

  @Column()
  bino: string; //  		varchar (20) 	null,				-- เลขที่ใบบิล VAT (BIwwwc-yymmdd-nnnn)
  @Column()
  bidate: Date; //  		datetime 	null,				-- วันที่ใบบิล VAT (yyyy-mm-dd 00:00:00)
  @Column()
  bitype: string; //  		char (1) 	null default '1',			-- ประเภทการขาย (1=ขายสด, 2=ขายเชื่อ)

  @Column()
  cstcode: string; //  		varchar (15) 	null,				-- [FK] รหัสลูกค้า (customer_branch)
  @Column()
  cstbcode: string; // 		varchar (10)	null,				-- [FK] เลขที่สาขาลูกค้า (customer_branch)

  @Column()
  biremark: string; //  		varchar (80) 	null,				-- หมายเหตุของบิลขาย vat

  @Column()
  birectype: string; //  		char (1) 	null default 'C',			-- ประเภทการชำระ (C=เงินสด, Q=เช็ค, T=โอนเงิน)

  @Column()
  biamount: number; //  		numeric (12,2) null default 0.00,		-- มูลค่ารวม
  @Column()
  bidisc: number; //  		numeric (8,2) 	null default 0.00,		-- มูลค่าส่วนลด (ส่วนลดเป็นบาท)
  @Column()
  biafterdisc: number; //  		numeric (12,2) null default 0.00,		-- มูลค่าหลังส่วนลด
  @Column()
  biprodamt: number; //		numeric (12,2) null default 0.00,		-- มูลค่าสินค้า
  @Column()
  bitax: number; //  		numeric (8,2) 	null default 0.00,		-- ภาษีมูลค่าเพิ่ม (VAT)
  @Column()
  binetamt: number; //  		numeric (12,2) null default 0.00,		-- มูลค่าสุทธิ (มูลค่าสินค้า + ภาษีมูลค่าเพิ่ม)

  @Column()
  bitowhs: string; //  		varchar (4) 	null,				-- คลังที่ขาย

  @Column()
  bisono: string; //		varchar (20) 	null,				-- เลขที่ใบบิลอย่างย่อ vat (bl_header.sono)
  @Column()
  bisodate: Date; //		datetime	null,				-- วันที่ใบบิลอย่างย่อ vat (bl_header.sodate)

  @Column()
  bistatus: string; //  		char (1) 	null default 'N',			-- สถานะเอกสาร (N=New, C=Cancel, U=Update)
  //  -- -------------------------------------------------------------------------------------------------------------------------------------------------------------

  @Column()
  bicdter: number; //  		integer 	null default 1,			-- ชำระเงินภายใน (วัน)
  @Column()
  biduedate: Date; //  		datetime 	null,				-- กำหนดชำระเงิน (วันที่)
  @Column()
  biuname: string; //  		varchar(10) 	null,				-- ชื่อผู้ทำรายการ
  @Column()
  bitime: string; //  		time 		null default '00:00:00',		-- เวลาที่ทำรายการ ("hh:mm:dd")
  @Column()
  bih_link: string; //		char (1)	null default 'N',			-- Status Link To Odoo
}
