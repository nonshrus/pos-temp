import { ItemUnitEntity } from '../../items/entities/item-unit.entity';
import { ItemEntity } from '../../items/entities/item.entity';
import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { RtHeaderEntity } from './rt-header.entity';
import { RtHeaderHistoryEntity } from './rth-acc.entity';

@Entity('rtd_acc')
export class RtDetailHistoryEntity {
  @PrimaryColumn()
  rtno: string; //  			varchar (20) 	null,				-- เลขที่ใบรับคืน
  @PrimaryColumn()
  iprod: string; //  		varchar (20) 	null,				-- รหัสสินค้า (item)
  @PrimaryColumn()
  rtserlno: string; //  		varchar (6) 	null,				-- Line No Sequence ("###")

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.0 })
  rtqty: string; //  		numeric (10,2) null default 0.00,		-- จำนวนรับคืน ตามหน่วยขาย
  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0.0 })
  rtpricunit: string; //  		numeric (8,2) 	null default 0.00,		-- ราคาขาย/หน่วยขาย
  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0.0 })
  rtpricdisc: string; //		numeric (8,2)	null default 0.00,		-- ส่วนลด/หน่วยขาย (ส่วนลดเป็นบาท)
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.0 })
  rtlineamt: string; //  		numeric (10,2) null default 0.00,		-- มูลค่าสินค้า (rtqty * rtpricunit)

  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0.0 })
  rtcstunit: string; //  		numeric (8,2) 	null default 0.00,		-- ต้นทุนเฉลี่ย/หน่วยหลัก

  @Column()
  untcode: string; //  		varchar (10) 	null,				-- หน่วยนับขาย
  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0.0 })
  untconv: string; //  		numeric (8,2) 	null default 0.00,		-- อัตราส่วน/หน่วยนับหลัก
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.0 })
  qty: string; //  			numeric (10,2) null default 0.00,		-- จำนวนตามหน่วยนับหลัก (rtqty * untconv)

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
  // @Column({ default: '01' })
  rtrcode: string; // char(2) -- เหตุผลการคืน
  @Column()
  rtdstatus: string; //		char(1)		null default "N",		-- สถานะรายการ (N, C, U)
  @Column()
  rtd_link: string; //		char (1)	null default 'N',			-- Status Link To Odoo

  @ManyToOne((type) => RtHeaderHistoryEntity)
  @JoinColumn({ name: 'rtno', referencedColumnName: 'rtno' })
  header?: RtHeaderHistoryEntity;

  @ManyToOne((type) => RtHeaderHistoryEntity, (rtHeader) => rtHeader.items)
  @JoinColumn({ name: 'rtno', referencedColumnName: 'rtno' })
  rt_header?: RtHeaderHistoryEntity;

  @ManyToOne((type) => ItemEntity)
  @JoinColumn({ name: 'iprod', referencedColumnName: 'iprod' })
  product?: ItemEntity;

  @ManyToOne((type) => ItemEntity)
  @JoinColumn({ name: 'iprod', referencedColumnName: 'iprod' })
  item?: ItemEntity;

  @ManyToOne((type) => ItemUnitEntity)
  @JoinColumn({ name: 'untcode', referencedColumnName: 'untcode' })
  unit?: ItemUnitEntity;
}
