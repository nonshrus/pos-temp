import { Column, Entity, JoinColumn, OneToMany, PrimaryColumn } from 'typeorm';
import { BlDetailEntity } from './bl-detail.entity';

@Entity('bl_header')
export class BlHeaderEntity {
  @PrimaryColumn()
  blh_pid: number; //		bigint		not null  auto_increment,	-- New Increment [PK]

  @Column()
  sono: string; //		varchar(20)	null,			-- เลขที่บิลขาย (BLww-yymmdd-nnnnn) (index)
  @Column()
  sodate: Date; //		datetime	null,			-- วันที่บิลขาย (yyyy-mm-dd 00:00:00)
  @Column()
  sotype: string; //  		char(1) 	null default '1',		-- ประเภทการขาย (1=ขายสด, 2=ขายเชื่อ)

  @Column()
  cstcode: string; //		varchar (15)	null,			-- รหัสลูกค้า (customer_branch) [FK]
  @Column()
  cstbcode: string; // 		varchar (10)	null,			-- เลขที่สาขาลูกค้า (customer_branch) [FK]

  @Column()
  soremark: string; //		varchar(80)	null default "-",		-- หมายเหตุของบิลขาย

  @Column()
  sorectype: string; //  		char(1) 	null default 'C',		-- ประเภทการชำระ (C=เงินสด, T=โอนเงิน, D=เงินสดและCredit Card)

  @Column()
  soamount: number; //  		numeric(12,2) 	null default 0.00,	-- มูลค่ารวม

  @Column()
  sodisc: number; //  		numeric(8,2) 	null default 0.00,	-- มูลค่าส่วนลดรวม = (sodisc_bill + sodisc_score)
  @Column()
  sodisc_bill: number; //		numeric(8,2) 	null default 0.00,	-- มูลค่าส่วนลด_ท้ายบิล
  @Column()
  sodisc_score: number; //	numeric(8,2) 	null default 0.00,	-- มูลค่าส่วนลด_แต้ม

  @Column()
  soafterdisc: number; //  		numeric(12,2) 	null default 0.00,	-- มูลค่าหลังส่วนลด
  @Column()
  soprodamt: number; //		numeric(12,2) 	null default 0.00,	-- มูลค่าสินค้า
  @Column()
  sotax: number; //  		numeric(8,2) 	null default 0.00,	-- ภาษีมูลค่าเพิ่ม
  @Column()
  sonetamt: number; //  		numeric(12,2) 	null default 0.00,	-- มูลค่าสุทธิ (มูลค่าสินค้า + ภาษีมูลค่าเพิ่ม)

  @Column()
  sonetamt_cash: number; //  		numeric(12,2) 	null default 0.00,		-- [NEW] มูลค่าสุทธิ (มูลค่าสินค้า + ภาษีมูลค่าเพิ่ม) - Cash
  @Column()
  sonetamt_credit: number; //  		numeric(12,2) 	null default 0.00,		-- [NEW] มูลค่าสุทธิ (มูลค่าสินค้า + ภาษีมูลค่าเพิ่ม) - Credit
  @Column()
  sonetamt_transfer: number; //		numeric(12,2) 	null default 0.00,		-- [NEW] มูลค่าสุทธิ (มูลค่าสินค้า + ภาษีมูลค่าเพิ่ม) - Transfer

  @Column()
  sotowhs: string; //		varchar(4)	null,			-- คลังที่ขาย

  @Column()
  socashrec: number; //		numeric(12,2)	null default 0.00,	-- จำนวนเงินที่รับ
  @Column()
  socashret: number; //		numeric(12,2)	null default 0.00,	-- จำนวนเงินที่ทอน

  @Column()
  sobino: string; //		varchar(20) 	null,			-- เลขที่ใบบิล VAT (""=ไม่มีบิล VAT, "BIww-yymmdd-nnnnn"=มีบิล VAT)

  @Column()
  sostatus: string; //  		char(1) 	null default 'N',		-- สถานะบิลขาย (N=New, C=Cancel, U=Update)

  @Column()
  socdterm: number; //		integer 		null default 1,		-- ชำระเงินภายใน (วัน)
  @Column()
  soduedate: Date; //		datetime	null,			-- กำหนดชำระเงิน  (วันที่)
  @Column()
  sorefbill: string; //		varchar(20)	null,			-- เอกสารอ้างอิงบิลขาย
  @Column()
  soflag: string; //		char(1)		null,			-- ประเภทการขาย (H=wholesale , P=retailsale/piece)
  @Column()
  uname: string; //		varchar(10)	null,			-- ผู้ทำรายการ
  @Column('time', { name: 'sotime' })
  sotime: Date; //  		time 		null default "00:00:00",	-- เวลาที่เปิดบิลขาย ("hh:mm:dd")
  @Column('time', { name: 'soclosetime' })
  soclosetime: Date; //		time		null default "00:00:00",	-- เวลาที่ปิดบิลขาย (Update ตอนพิมพ์บิล)
  @Column()
  soposno: string; //		char(1)		null default "1",		-- หมายเลขเครื่อง POS ที่ขาย
  @Column()
  blh_link: string; //		char(1)		null default 'N',		-- Status Link To Odoo

  @Column()
  score_blf: number; //		integer		null default 0,		-- แต้มสะสมยกมา
  @Column()
  score_rec: number; //		integer		null default 0,		-- แต้มที่ได้รับครั้งนี้
  @Column()
  score_use: number; //		integer		null default 0,		-- แต้มที่ใข้ไปครั้งนี้
  @Column()
  score_bal: number; //		integer		null default 0,		-- แต้มสะสมคงเหลือยกไป

  @Column()
  sototsku: number; //		integer		null default 0,		-- จำนวนรายการสินค้าในบิล (SKU)
  @Column()
  sototqty: number; //		integer		null default 0,		-- จำนวนชิ้นของสินค้าในบิล (QTY)

  @Column()
  sototcost: number; //		numeric(12,2)	null default 0.00,		-- จำนวนต้นทุนขาย

  @OneToMany((type) => BlDetailEntity, (blDetail) => blDetail.header)
  @JoinColumn({ name: 'sono', referencedColumnName: 'sono' })
  childs?: BlDetailEntity[];
}
