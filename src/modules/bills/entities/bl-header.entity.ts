import { CustomerBranchEntity } from '../../customers/entities/customer-branch.entity';
import { CustomerEntity } from '../../customers/entities/customer.entity';
import { UserXunEntity } from '../../users/entities/user-xun.entity';
import { WarehouseEntity } from '../../warehouses/entities/warehouse.entity';
import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';
import { BlDetailEntity } from './bl-detail.entity';

@Entity('bl_header')
export class BlHeaderEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  sono: string; //		varchar(20)	null,			-- เลขที่บิลขาย (BLww-yymmdd-nnnnn) (index)
  @Column({ name: 'sodate', type: 'datetime' })
  sodate: string; //		datetime	null,			-- วันที่บิลขาย (yyyy-mm-dd 00:00:00)
  @Column({ type: 'char', default: '1' })
  sotype?: string; //  		char(1) 	null default '1',		-- ประเภทการขาย (1=ขายสด, 2=ขายเชื่อ)

  @Column({ type: 'varchar', length: 15 })
  cstcode: string; //		varchar (15)	null,			-- รหัสลูกค้า (customer_branch) [FK]
  @Column({ type: 'varchar', length: 10 })
  cstbcode: string; // 		varchar (10)	null,			-- เลขที่สาขาลูกค้า (customer_branch) [FK]

  @Column({ type: 'varchar', length: 80, default: '-' })
  soremark?: string; //		varchar(80)	null default "-",		-- หมายเหตุของบิลขาย

  @Column({ type: 'char', length: 1, default: 'C' })
  sorectype?: string; //  		char(1) 	null default 'C',		-- ประเภทการชำระ (C=เงินสด, T=โอนเงิน, D=เงินสดและCredit Card)

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0.0 })
  soamount?: string; //  		numeric(12,2) 	null default 0.00,	-- มูลค่ารวม

  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  sodisc?: string; //  		numeric(8,2) 	null default 0.00,	-- มูลค่าส่วนลดรวม = (sodisc_bill + sodisc_score)
  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  sodisc_bill?: string; //		numeric(8,2) 	null default 0.00,	-- มูลค่าส่วนลด_ท้ายบิล
  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  sodisc_score?: string; //	numeric(8,2) 	null default 0.00,	-- มูลค่าส่วนลด_แต้ม

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  soafterdisc?: string; //  		numeric(12,2) 	null default 0.00,	-- มูลค่าหลังส่วนลด
  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  soprodamt?: string; //		numeric(12,2) 	null default 0.00,	-- มูลค่าสินค้า
  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  sotax?: string; //  		numeric(8,2) 	null default 0.00,	-- ภาษีมูลค่าเพิ่ม
  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  sonetamt?: string; //  		numeric(12,2) 	null default 0.00,	-- มูลค่าสุทธิ (มูลค่าสินค้า + ภาษีมูลค่าเพิ่ม)
  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  sonetamt_receive?: string; //  		numeric(12,2) 	null default 0.00,	-- มูลค่าสุทธิ (ยอดเต็ม)
  @Column({ type: 'decimal', precision: 10, scale: 2, default: '0.00' })
  sonetamt_remain?: string; //  		numeric(12,2) 	null default 0.00,	-- มูลค่าสุทธิ (เศษ)

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  sonetamt_cash?: string; //  		numeric(12,2) 	null default 0.00,		-- [NEW] มูลค่าสุทธิ (มูลค่าสินค้า + ภาษีมูลค่าเพิ่ม) - Cash
  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  sonetamt_credit?: string; //  		numeric(12,2) 	null default 0.00,		-- [NEW] มูลค่าสุทธิ (มูลค่าสินค้า + ภาษีมูลค่าเพิ่ม) - Credit
  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  sonetamt_transfer?: string; //		numeric(12,2) 	null default 0.00,		-- [NEW] มูลค่าสุทธิ (มูลค่าสินค้า + ภาษีมูลค่าเพิ่ม) - Transfer

  @Column()
  sotowhs: string; //		varchar(4)	null,			-- คลังที่ขาย

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  socashrec?: string; //		numeric(12,2)	null default 0.00,	-- จำนวนเงินที่รับ
  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  socashret?: string; //		numeric(12,2)	null default 0.00,	-- จำนวนเงินที่ทอน

  @Column({ type: 'varchar', length: 20 })
  sobino?: string; //		varchar(20) 	null,			-- เลขที่ใบบิล VAT (""=ไม่มีบิล VAT, "BIww-yymmdd-nnnnn"=มีบิล VAT)

  @Column({ type: 'char', default: 'N' })
  sostatus?: string; //  		char(1) 	null default 'N',		-- สถานะบิลขาย (N=New, C=Cancel, U=Update)

  @Column({ type: 'int', default: 1 })
  socdterm?: number; //		integer 		null default 1,		-- ชำระเงินภายใน (วัน)
  @Column({ type: 'datetime' })
  soduedate?: string; //		datetime	null,			-- กำหนดชำระเงิน  (วันที่)
  @Column({ type: 'varchar', length: 20 })
  sorefbill?: string; //		varchar(20)	null,			-- เอกสารอ้างอิงบิลขาย
  @Column({ type: 'char', length: 1 })
  soflag?: string; //		char(1)		null,			-- ประเภทการขาย (H=wholesale , P=retailsale/piece)
  @Column({ type: 'varchar', length: 10 })
  uname?: string; //		varchar(10)	null,			-- ผู้ทำรายการ
  @Column('time', { name: 'sotime' })
  sotime?: string; //  		time 		null default "00:00:00",	-- เวลาที่เปิดบิลขาย ("hh:mm:dd")
  @Column('time', { name: 'soclosetime' })
  soclosetime?: string; //		time		null default "00:00:00",	-- เวลาที่ปิดบิลขาย (Update ตอนพิมพ์บิล)
  @Column({ type: 'char', length: 1, default: '1' })
  soposno?: string; //		char(1)		null default "1",		-- หมายเลขเครื่อง POS ที่ขาย
  @Column({ type: 'char', length: 1, default: 'N' })
  blh_link?: string; //		char(1)		null default 'N',		-- Status Link To Odoo

  @Column({ type: 'int', default: 0 })
  score_blf?: number; //		integer		null default 0,		-- แต้มสะสมยกมา
  @Column({ type: 'int', default: 0 })
  score_rec?: number; //		integer		null default 0,		-- แต้มที่ได้รับครั้งนี้
  @Column({ type: 'int', default: 0 })
  score_use?: number; //		integer		null default 0,		-- แต้มที่ใข้ไปครั้งนี้
  @Column({ type: 'int', default: 0 })
  score_bal?: number; //		integer		null default 0,		-- แต้มสะสมคงเหลือยกไป

  @Column({ type: 'int', default: 0 })
  sototsku?: number; //		integer		null default 0,		-- จำนวนรายการสินค้าในบิล (SKU)
  @Column({ type: 'int', default: 0 })
  sototqty?: number; //		integer		null default 0,		-- จำนวนชิ้นของสินค้าในบิล (QTY)

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  sototcost?: string; //		numeric(12,2)	null default 0.00,		-- จำนวนต้นทุนขาย

  /**
   * New field add when 2022-12-23
  `sototpric` decimal(12,2) DEFAULT '0.00',
  `sototdisc` decimal(12,2) DEFAULT '0.00',
  `sodisc_coupon` decimal(8,2) DEFAULT '0.00',
  `sodisc_perc` decimal(8,2) DEFAULT '0.00',
  `sodisc_bath` decimal(8,2) DEFAULT '0.00',
   */

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  sototpric?: string; //		numeric(12,2)	null default 0.00,		-- จำนวนยอดขายมูลค่าสินค้าทั้งหมด

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  sototdisc?: string; //		numeric(12,2)	null default 0.00,		-- จำนวนส่วนลดการค้าทั้งหมด

  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  sodisc_coupon?: string; //		numeric(8,2)	null default 0.00,		-- จำนวนส่วนลดการค้าทั้งหมดจากคูปอง
  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  sodisc_perc?: string; //		numeric(8,2)	null default 0.00,		-- จำนวนส่วนลดการค้าทั้งหมดจากลดเป็นเปอร์เซน
  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  sodisc_bath?: string; //		numeric(8,2)	null default 0.00,		-- จำนวนส่วนลดการค้าทั้งหมดจากลดเป็นจำนวนบาท

  @OneToMany((type) => BlDetailEntity, (blDetail) => blDetail.header)
  @JoinColumn({ name: 'sono', referencedColumnName: 'sono' })
  childs?: BlDetailEntity[];

  @OneToMany((type) => BlDetailEntity, (blDetail) => blDetail.bl_header)
  @JoinColumn({ name: 'sono', referencedColumnName: 'sono' })
  items?: BlDetailEntity[];

  @ManyToOne((type) => WarehouseEntity)
  @JoinColumn({ name: 'sotowhs', referencedColumnName: 'wmwhs' })
  warehouse?: WarehouseEntity;

  @ManyToOne((type) => UserXunEntity)
  @JoinColumn({ name: 'uname', referencedColumnName: 'uname' })
  user?: UserXunEntity;

  @ManyToOne((type) => CustomerEntity)
  @JoinColumn({ name: 'cstcode', referencedColumnName: 'cstcode' })
  customer?: CustomerEntity;

  @ManyToOne((type) => CustomerBranchEntity)
  @JoinColumn({ name: 'cstbcode', referencedColumnName: 'cstbcode' })
  customer_branch?: CustomerBranchEntity;
}
