import { CustomerBranchEntity } from 'src/modules/customers/entities/customer-branch.entity';
import { CustomerEntity } from 'src/modules/customers/entities/customer.entity';
import { WarehouseEntity } from 'src/modules/warehouses/entities/warehouse.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { RtDetailEntity } from './rt-detail.entity';

@Entity('rt_header')
export class RtHeaderEntity {
  @PrimaryGeneratedColumn()
  rth_pid: number; //		bigint		not null  auto_increment,	-- New Increment [PK]

  @Column({ unique: true })
  rtno: string; //  			varchar (20) 	null,				-- เลขที่ใบรับคืน/ลดหนี้ (RTwwwc-yymmdd-nnnn)
  @Column()
  rtdate: string; //  		datetime 	null,				-- วันที่ใบรับคืน/ลดหนี้ (yyyy-mm-dd 00:00:00)
  @Column({ default: '1' })
  rttype: string; //  		char (1) 	null default '1',			-- ประเภทการขาย (1=ขายสด, 2=ขายเชื่อ)

  @Column()
  cstcode: string; //  		varchar (15) 	null,				-- [FK] รหัสลูกค้า (customer_branch)
  @Column()
  cstbcode: string; // 		varchar (10)	null,				-- [FK] เลขที่สาขาลูกค้า (customer_branch)

  @Column()
  rtremark: string; //  		varchar (80) 	null,				-- หมายเหตุของใบรับคืน/ลดหนี้

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0.0 })
  rtamount: string; //  		numeric (12,2) null default 0.00,		-- รวมเงินค่าสินค้า (A)
  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0.0 })
  rtdisc: string; //  		numeric (8,2) 	null default 0.00,		-- มูลค่าส่วนลด (ต้องเทียบสัดส่วนจาก Invoice เดิม) (B)
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0.0 })
  rtafterdisc: string; //  		numeric (12,2) null default 0.00,		-- ยอดหลังหักส่วนลด (C = A - B)
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0.0 })
  rtsoamount_org: string; //	numeric (12,2) null default 0.00,		-- มูลค่าสินค้าตามใบกำกับภาษีเดิม (D)
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0.0 })
  rtsoamount_act: string; //	numeric (12,2) null default 0.00,		-- มูลค่าสินค้าที่ถูกต้อง (G = D - F)
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0.0 })
  rtprodamt: string; //			numeric (12,2) null default 0.00,		-- ผลต่าง (มูลค่าสินค้า) (F = C - E)
  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0.0 })
  rttax: string; //  		numeric (8,2) 	null default 0.00,		-- ภาษีมูลค่าเพิ่ม VAT (E = (7.00 * C)/107.00))
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0.0 })
  rtnetamt: string; //		numeric (12,2) null default 0.00,		-- จำนวนเงินรวมทั้งสิ้น (H = E + F)
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0.0 })
  rttotcost: string; //		numeric (12,2) null default 0.00,		-- จำนวนต้นทุนรับคืน

  @Column()
  rttowhs: string; //  		varchar (4) 	null,				-- คลังที่ขาย

  @Column()
  rtsono: string; //		varchar (20) 	null,				-- เลขที่ใบบิลอย่างย่อ vat (bl_header.sono)
  @Column()
  rtsodate: string; //		datetime	null,				-- วันที่ใบบิลอย่างย่อ vat (bl_header.sodate)

  @Column({ default: 'N' })
  rtstatus: string; //  		char (1) 	null default 'N',			-- สถานะเอกสาร (N=New, C=Cancel, U=Update)

  @Column()
  rtuname: string; //  		varchar (10) 	null,				-- ชื่อผู้ทำรายการ
  @Column({ default: '00:00:00' })
  rttime: string; //  		time 		null default '00:00:00',		-- เวลาที่ทำรายการ ("hh:mm:dd")
  @Column({ default: 'N' })
  rth_link: string; //		char (1)	null default 'N',			-- Status Link To Odoo

  @OneToMany((type) => RtDetailEntity, (rtDetail) => rtDetail.header)
  @JoinColumn({ name: 'rth_pid', referencedColumnName: 'rth_pid' })
  childs?: RtDetailEntity[];

  @OneToMany((type) => RtDetailEntity, (rtDetail) => rtDetail.rt_header)
  @JoinColumn({ name: 'rth_pid', referencedColumnName: 'rth_pid' })
  items?: RtDetailEntity[];

  @ManyToOne((type) => CustomerEntity)
  @JoinColumn({ name: 'cstcode', referencedColumnName: 'cstcode' })
  customer?: CustomerEntity;

  @ManyToOne((type) => CustomerBranchEntity)
  @JoinColumn({ name: 'cstcode', referencedColumnName: 'cstcode' })
  @JoinColumn({ name: 'cstbcode', referencedColumnName: 'cstbcode' })
  customer_branch?: CustomerBranchEntity;


  @ManyToOne((type) => WarehouseEntity)
  @JoinColumn({ name: 'rttowhs', referencedColumnName: 'wmwhs' })
  warehouse?: WarehouseEntity;
}
