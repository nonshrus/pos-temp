import { AmphurEntity } from '../../locations/entities/amphur.entity';
import { ProvinceEntity } from '../../locations/entities/province.entity';
import { TambonEntity } from '../../locations/entities/tambon.entity';
import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';

@Entity('warehouse')
export class WarehouseEntity {
  @PrimaryColumn()
  wmwhs: string; //  		varchar (4)	not null,		-- [PK] รหัสคลังสินค้า
  @Column()
  wmdesc: string; // 		varchar (60)	null default  '-',		-- ชือคลังสินค้า/รายละเอียดคลัง

  @Column()
  wmadd_no: string; // 		varchar (10)	null default '-',		-- ที่อยู่ (เลขที่)
  @Column()
  wmadd_alley: string; // 	varchar (40)	null default '-',		-- ที่อยู่ (ซอย)
  @Column()
  wmadd_street: string; // 	varchar (45)	null default '-',		-- ที่อยู่ (ถนน)
  @Column()
  wmadd_moo: string; // 	varchar (5)	null default '-',		-- ที่อยู่ (หมู่ที่)

  @Column()
  tmbn_code: string; // 		varchar (15)	null,			-- [FK] รหัสตำบล
  @Column()
  ampr_code: string; //		varchar (15)	null,			-- [FK] รหัสอำเภอ
  @Column()
  prvn_code: string; //		varchar (15)	null,			-- [FK] รหัสจังหวัด

  @Column()
  wmtelno: string; //		varchar (20)	null default  '-',		-- โทรศัพย์ของสาขา
  @Column()
  wmbrnno: string; //		varchar (10)	null default  '-',		-- หมายเลขสาขา (ที่จดทะเบียนสาขา)
  @Column()
  wmbrnname: string; //		varchar (60)	null default  '-',		-- ชื่อสาขา (ที่จดทะเบียนสาขา)
  @Column()
  wmtaxstatus?: string; //		char(1)		null default  'N',	-- สถานะภาษีมูลค่าเพิ่ม (Y=VAT, N=None VAT)
  @Column()
  wmtype: string; // 		char(1)		null default  'D',	-- ลักษณะการใช้งาน (D=เปิด-ซื้อขาย, N=ไม่เปิด-ซื้อขาย, C=ยกเลิกกิจการ )
  @Column()
  wmcashchange?: number; //	numeric (10,2)	null default  0.00,	-- เงินทอนประจำสาขา

  @Column()
  wmupdate?: string; //		date		null,			-- วันที่ - เวลาทำรายการของ odoo [ODOO]
  @Column()
  wmactive?: string; //		char (1)	null default 'Y',		-- สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)

  @Column()
  wmowntype: string; //		char (1)	null default '1',		-- 1=บริษัท,2=ผู้ร่วมทุน
  @Column()
  wmpricetype?: string; //		char (1)	null default '3',		-- ใช้ราคาขายที่ 3
  @Column()
  wmdnlnkdtm?: string; //		datetime	null,			--
  @Column()
  wmuplnkdtm?: string; //		datetime	null,			--
  @Column()
  wmdownlinkallow?: string; //	char (1)	null default '1',		--
  @Column()
  wmuplinkallow?: string; //	char (1)	null default '1',		--
  @Column()
  wmiscoupon?: string; //		char (1)	null default 'N',		-- ใช้คูปองส่วนลดได้

  @Column()
  wmdiscount_item?: string; //	char (1)	null default 'N'		-- ส่วนลด สินค้า
  @Column()
  wmdiscount_bill?: string; //	char (1)	null default 'N'		-- ส่วนลด ท้ายบิล

  @ManyToOne((type) => TambonEntity)
  @JoinColumn({ name: 'tmbn_code', referencedColumnName: 'tmbn_code' })
  tambon?: TambonEntity;

  @ManyToOne((type) => AmphurEntity)
  @JoinColumn({ name: 'ampr_code', referencedColumnName: 'ampr_code' })
  amphur?: AmphurEntity;

  @ManyToOne((type) => ProvinceEntity)
  @JoinColumn({ name: 'prvn_code', referencedColumnName: 'prvn_code' })
  province?: ProvinceEntity;
}
