import { ItemEntity } from '../../items/entities/item.entity';
import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { BlHeaderEntity } from './bl-header.entity';
import { ItemUnitEntity } from '../../items/entities/item-unit.entity';

@Entity('bl_detail')
export class BlDetailEntity {
  @PrimaryColumn()
  sono?: string; //			varchar(20)	null,				-- เลขที่บิลขาย (index)

  @PrimaryColumn()
  iprod?: string; //			varchar(20)	null,				-- รหัสสินค้า (แฟ้มข้อมูลสินค้า - item) (index)

  @PrimaryColumn()
  soserlno?: string; //		varchar(6)	null,				-- Sequence Line No ("###") (index)

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.0 })
  soqty?: string; //			numeric(10,2)	null default 0.00,		-- จำนวนขาย (หน่วนขาย)
  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0.0 })
  sopricunit?: string; //		numeric(8,2)	null default 0.00,		-- ราคาขาย/หน่วยขาย
  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0.0 })
  sopricdisc?: string; //		numeric(8,2)	null default 0.00,		-- ส่วนลด/หน่วยขาย
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.0 })
  solineamt?: string; //		numeric(10,2)	null default 0.00,		-- มูลค่าสินค้า (soqty * sopricunit)

  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0.0 })
  socstunit?: string; //		numeric(8,2)	null default 0.00,		-- ต้นทุนเฉลี่ย/หน่วยหลัก

  @Column()
  untcode?: string; //			varchar(10)	null,				-- หน่วยนับขาย
  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0.0 })
  untconv?: string; //		numeric(8,2)	null default 0.00,		-- อัตราส่วน/หน่วยนับหลัก
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.0 })
  qty?: string; //			numeric(10,2)	null default 0.00,		-- จำนวนตามหน่วยนับหลัก (soqty * untconv)
  @Column({ default: 'N' })
  soretflag?: string; //		char(1)		null default 'N',			-- สถานะการรับคืน (Y=รับคืนสินค้าแล้ว, N=ยังไม่มีการรับคืน)
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.0 })
  retqty?: string; //		numeric(10,2)	null default 0.00,		-- จำนวนที่รับคืนตามหน่วยหน่วนขาย

  @Column({ default: 'N' })
  solinetype?: string; //		char(1)		null default 'N',			-- ประเภทรายการขาย
  /*
    -- "N"= สินค้าที่ขายปกติ
    -- "J"= สินค้าขายขั้นบันได packsize
    -- "B"= สินค้าบุฟเฟต์
    -- "D"= สินค้าลดราคา
    -- "E"= สินค้าแลกซื้อ
    -- "S"= สินค้าชุด/จับคู่
    -- "C"= สินค้ายกเลิก  (*** ไม่โอนให้ Odoo ***)
  */
  @Column('time', { name: 'soinserttime' })
  soinserttime?: string; //		time		null default "00:00:00",	-- เวลาที่เพิ่มรายการ (hh:mm:ss)
  @Column('time', { name: 'socanceltime' })
  socanceltime?: string; //	time		null default "00:00:00",	-- เวลาที่ยกเลิกรายการ (hh:mm:ss)
  @Column({ default: 'N' })
  bldstatus?: string; //		char(1)		null default "N",		-- สถานะรายการ (N, C, U)
  @Column({ default: 'N' })
  bld_link?: string; //		char(1)		null default 'N',			-- Status Link To Odoo

  /**
   *  New field add when 2022-12-23
  `sopricamt` decimal(10,2) DEFAULT '0.00',
  `sodiscamt` decimal(10,2) DEFAULT '0.00',
   */

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.0 })
  sopricamt?: string; //		numeric(10,2)	null default 0.00,		-- มูลค่าขาย
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.0 })
  sodiscamt?: string; //		numeric(10,2)	null default 0.00,		-- มูลค่าส่วนลดการค้า

  @ManyToOne((type) => BlHeaderEntity)
  @JoinColumn({ name: 'sono', referencedColumnName: 'sono' })
  header?: BlHeaderEntity;

  @ManyToOne((type) => BlHeaderEntity)
  @JoinColumn({ name: 'sono', referencedColumnName: 'sono' })
  bl_header?: BlHeaderEntity;

  @ManyToOne((type) => ItemEntity)
  @JoinColumn({ name: 'iprod', referencedColumnName: 'iprod' })
  item?: ItemEntity;

  // @ManyToOne((type) => ItemBarcodeEntity)
  // @JoinColumn({ name: 'iprod', referencedColumnName: 'barcode' })
  // item_barcode?: ItemBarcodeEntity;

  @ManyToOne((type) => ItemUnitEntity)
  @JoinColumn({ name: 'untcode', referencedColumnName: 'untcode' })
  unit?: ItemUnitEntity;
}
