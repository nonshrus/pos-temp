import {
  Column,
  Entity,
  JoinColumn,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BiDetailEntity } from './bi-detail.entity';

@Entity('bi_header')
export class BiHeaderEntity {
  @PrimaryGeneratedColumn()
  bih_pid: number; //		bigint		not null  auto_increment,	-- New Increment [PK]

  @Column({ type: 'varchar', length: 20 })
  bino: string; //  		varchar (20) 	null,				-- เลขที่ใบบิล VAT (BIwwwc-yymmdd-nnnn)
  @Column({ type: 'datetime' })
  bidate: string; //  		datetime 	null,				-- วันที่ใบบิล VAT (yyyy-mm-dd 00:00:00)
  @Column({ type: 'char', length: 1 })
  bitype: string; //  		char (1) 	null default '1',			-- ประเภทการขาย (1=ขายสด, 2=ขายเชื่อ)

  @Column({ type: 'varchar', length: 15 })
  cstcode: string; //  		varchar (15) 	null,				-- [FK] รหัสลูกค้า (customer_branch)
  @Column({ type: 'varchar', length: 10 })
  cstbcode: string; // 		varchar (10)	null,				-- [FK] เลขที่สาขาลูกค้า (customer_branch)

  @Column({ type: 'varchar', length: 80 })
  biremark: string; //  		varchar (80) 	null,				-- หมายเหตุของบิลขาย vat

  @Column({ type: 'char', length: 1, default: 'C' })
  birectype: string; //  		char (1) 	null default 'C',			-- ประเภทการชำระ (C=เงินสด, Q=เช็ค, T=โอนเงิน)

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  biamount: string; //  		numeric (12,2) null default 0.00,		-- มูลค่ารวม
  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  bidisc: string; //  		numeric (8,2) 	null default 0.00,		-- มูลค่าส่วนลด (ส่วนลดเป็นบาท)
  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  biafterdisc: string; //  		numeric (12,2) null default 0.00,		-- มูลค่าหลังส่วนลด
  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  biprodamt: string; //		numeric (12,2) null default 0.00,		-- มูลค่าสินค้า
  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  bitax: string; //  		numeric (8,2) 	null default 0.00,		-- ภาษีมูลค่าเพิ่ม (VAT)
  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  binetamt: string; //  		numeric (12,2) null default 0.00,		-- มูลค่าสุทธิ (มูลค่าสินค้า + ภาษีมูลค่าเพิ่ม)

  @Column({ type: 'varchar', length: 4 })
  bitowhs: string; //  		varchar (4) 	null,				-- คลังที่ขาย

  @Column({ type: 'varchar', length: 20 })
  bisono: string; //		varchar (20) 	null,				-- เลขที่ใบบิลอย่างย่อ vat (bl_header.sono)
  @Column({ type: 'datetime' })
  bisodate: string; //		datetime	null,				-- วันที่ใบบิลอย่างย่อ vat (bl_header.sodate)

  @Column({ type: 'char', length: 1, default: 'N' })
  bistatus: string; //  		char (1) 	null default 'N',			-- สถานะเอกสาร (N=New, C=Cancel, U=Update)
  //  -- -------------------------------------------------------------------------------------------------------------------------------------------------------------

  @Column({ type: 'int', default: 1 })
  bicdterm: number; //  		integer 	null default 1,			-- ชำระเงินภายใน (วัน)
  @Column({ type: 'datetime' })
  biduedate: string; //  		datetime 	null,				-- กำหนดชำระเงิน (วันที่)
  @Column({ type: 'varchar', length: 10 })
  biuname: string; //  		varchar(10) 	null,				-- ชื่อผู้ทำรายการ
  @Column({ type: 'time', default: '00:00:00' })
  bitime: string; //  		time 		null default '00:00:00',		-- เวลาที่ทำรายการ ("hh:mm:dd")
  @Column({ type: 'char', length: 1, default: 'N' })
  bih_link: string; //		char (1)	null default 'N',			-- Status Link To Odoo

  @OneToMany((type) => BiDetailEntity, (biDetail) => biDetail.bi_header)
  @JoinColumn({ name: 'bih_pid', referencedColumnName: 'bih_pid' })
  items?: BiDetailEntity[];
}
