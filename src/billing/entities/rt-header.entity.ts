import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('rt_header')
export class RtHeaderEntity {
  @PrimaryColumn()
  rth_pid: number; //		bigint		not null  auto_increment,	-- New Increment [PK]

  @Column()
  rtno: string; //  			varchar (20) 	null,				-- เลขที่ใบรับคืน/ลดหนี้ (RTwwwc-yymmdd-nnnn)
  @Column()
  rtdate: Date; //  		datetime 	null,				-- วันที่ใบรับคืน/ลดหนี้ (yyyy-mm-dd 00:00:00)
  @Column()
  rttype: string; //  		char (1) 	null default '1',			-- ประเภทการขาย (1=ขายสด, 2=ขายเชื่อ)

  @Column()
  cstcode: string; //  		varchar (15) 	null,				-- [FK] รหัสลูกค้า (customer_branch)
  @Column()
  cstbcode: string; // 		varchar (10)	null,				-- [FK] เลขที่สาขาลูกค้า (customer_branch)

  @Column()
  rtremark: string; //  		varchar (80) 	null,				-- หมายเหตุของใบรับคืน/ลดหนี้

  @Column()
  rtamount: number; //  		numeric (12,2) null default 0.00,		-- รวมเงินค่าสินค้า (A)
  @Column()
  rtdisc: number; //  		numeric (8,2) 	null default 0.00,		-- มูลค่าส่วนลด (ต้องเทียบสัดส่วนจาก Invoice เดิม) (B)
  @Column()
  rtafterdisc: number; //  		numeric (12,2) null default 0.00,		-- ยอดหลังหักส่วนลด (C = A - B)
  @Column()
  rtsoamount_org: number; //	numeric (12,2) null default 0.00,		-- มูลค่าสินค้าตามใบกำกับภาษีเดิม (D)
  @Column()
  rtsoamount_act: number; //	numeric (12,2) null default 0.00,		-- มูลค่าสินค้าที่ถูกต้อง (G = D - F)
  @Column()
  rtprodamt: number; //			numeric (12,2) null default 0.00,		-- ผลต่าง (มูลค่าสินค้า) (F = C - E)
  @Column()
  rttax: number; //  		numeric (8,2) 	null default 0.00,		-- ภาษีมูลค่าเพิ่ม VAT (E = (7.00 * C)/107.00))
  @Column()
  rtnetamt: number; //		numeric (12,2) null default 0.00,		-- จำนวนเงินรวมทั้งสิ้น (H = E + F)
  @Column()
  rttotcost: number; //		numeric (12,2) null default 0.00,		-- จำนวนต้นทุนรับคืน

  @Column()
  rttowhs: string; //  		varchar (4) 	null,				-- คลังที่ขาย

  @Column()
  rtsono: string; //		varchar (20) 	null,				-- เลขที่ใบบิลอย่างย่อ vat (bl_header.sono)
  @Column()
  rtsodate: Date; //		datetime	null,				-- วันที่ใบบิลอย่างย่อ vat (bl_header.sodate)

  @Column()
  rtstatus: string; //  		char (1) 	null default 'N',			-- สถานะเอกสาร (N=New, C=Cancel, U=Update)

  @Column()
  rtuname: string; //  		varchar (10) 	null,				-- ชื่อผู้ทำรายการ
  @Column()
  rttime: string; //  		time 		null default '00:00:00',		-- เวลาที่ทำรายการ ("hh:mm:dd")
  @Column()
  rth_link: string; //		char (1)	null default 'N',			-- Status Link To Odoo
}
