import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BiHeaderEntity } from './bi-header.entity';

@Entity('bi_detail')
export class BiDetailEntity {
  @PrimaryGeneratedColumn()
  bid_pid: number; //		bigint		not null  auto_increment,	-- New Increment [PK]
  @Column()
  bih_pid: number; //		bigint		null,				-- Link bi_header [FK]
  // --
  @Column({ type: 'varchar', length: 20 })
  bino: string; //  		varchar (20) 	null,				-- เลขที่ใบ VAT
  @Column({ type: 'varchar', length: 20 })
  iprod: string; //  		varchar (20) 	null,				-- รหัสสินค้า (item)
  @Column({ type: 'varchar', length: 6 })
  biserlno: string; //  		varchar (6) 	null,				-- Line No Sequence ("###")
  // --
  @Column({ type: 'decimal', precision: 10, scale: 2, default: '0.00' })
  biqty: string; //  		numeric (10,2) null default 0.00,		-- จำนวนขาย
  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  bipricunit: string; //  		numeric (8,2) 	null default 0.00,		-- ราคาขาย/หน่วยขาย
  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  bipricdisc: string; //		numeric (8,2)	null default 0.00,		-- ส่วนลด/หน่วยขาย (ส่วนลดเป็นบาท)
  @Column({ type: 'decimal', precision: 10, scale: 2, default: '0.00' })
  bilineamt: string; //  		numeric (10,2) null default 0.00,		-- มูลค่าสินค้า (biqty * bipricunit)
  // --
  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  bicstunit: string; //  		numeric (8,2) 	null default 0.00,		-- ต้นทุนเฉลี่ย/หน่วยหลัก
  // --
  @Column({ type: 'varchar', length: 10 })
  untcode: string; //  		varchar (10) 	null,				-- หน่วยนับขาย
  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  untconv: string; //  		numeric (8,2) 	null default 0.00,		-- อัตราส่วน/หน่วยนับหลัก
  @Column({ type: 'decimal', precision: 10, scale: 2, default: '0.00' })
  qty: string; //  			numeric (10,2) null default 0.00,		-- จำนวนตามหน่วยนับหลัก (biqty * untconv)
  // -- -------------------------------------------------------------------------------------------------------------------------------------------------------------
  @Column({ type: 'char', length: 1, default: 'N' })
  bilinetype: string; //		char(1)		null default 'N',			-- ประเภทรายการขาย
  /*								-- "N"= สินค้าที่ขายปกติ
									-- "B"= สินค้าบุฟเฟต์
									-- "D"= สินค้าลดราคา
									-- "E"= สินค้าแลกซื้อ
									-- "S"= สินค้าชุด/จับคู่
									-- "C"= สินค้ายกเลิก (*** ไม่โอนให้ Odoo ***)
  */
  @Column({ type: 'char', default: 'N' })
  bidstatus: string; //		char(1)		null default "N",		-- สถานะรายการ (N, C, U)
  @Column({ type: 'char', length: 'N' })
  bid_link: string; //		char (1)	null default 'N',			-- Status Link To Odoo

  @ManyToOne((type) => BiHeaderEntity)
  @JoinColumn({ name: 'bih_pid', referencedColumnName: 'bih_pid' })
  bi_header?: BiHeaderEntity;
}
