import { Column, Entity, PrimaryColumn } from 'typeorm';

/*
  แฟ้มข้อมูล CCF Shift Survey
  CONSTRAINT pk_whsdd_shsry PRIMARY KEY  ( shsrywhs, shsryyyyy, shsrymm, shsrydd, shsrycashno, shsryseqno )
*/
@Entity('whsdd_shsry')
export class CashierShiftSurveyEntity {
  @PrimaryColumn()
  shsrywhs: string; //   		varchar (4)	not  null,			-- [PK] รหัสคลัง ("001", "002", )
  @PrimaryColumn()
  shsryyyyy: string; //   		char (4)		not  null,			-- [PK] ปีทำรายการ ("2018", "2019")
  @PrimaryColumn()
  shsrymm: string; //   		char (2)		not  null,			-- [PK] เดือนทำรายการ ("01", "02", .., "12")
  @PrimaryColumn()
  shsrydd: string; //   		char (2)		not  null,			-- [PK] วันที่ทำรายการ ("01", "02", .., "31")
  @PrimaryColumn()
  shsrycashno: string; //   		char (2)		not  null,			-- [PK] Cashier ลำดับที่ ("01", "02", )

  @PrimaryColumn()
  shsryseqno: string; //   		char (2)		not  null,			-- [PK] ครั้งที่ Shift Survey ("01", "02", )

  @Column({ default: 0.0 })
  shsryamt_chng_resve?: number; //	numeric (10,2)	null  default '0.00',		-- (A) จำนวนเงินสำรองทอนของ Cashier No
  @Column({ default: 0.0 })
  shsryamt_chng?: number; //		numeric (10,2)	null  default '0.00',		-- (B) เงินทอนประจำ Cashier No
  @Column({ default: 0.0 })
  shsryamt_pick?: number; //   		numeric (10,2)	null  default '0.00',		-- (C) จำนวนเงินที่ดึงทั้งหมด
  @Column({ default: 0.0 })
  shsryamt_drawer?: number; //		numeric (10,2)	null  default '0.00',		-- (D) จำนวนเงินในลิ้นชักทั้งหมด
  @Column({ default: 0.0 })
  shsryamt_com?: number; //		numeric (10,2)	null  default '0.00',		-- (E) จำนวนเงินขายสดตาม Computer
  /*
								-- D + E = A + B + (C - (E - B))	: เงินถูกต้อง
								-- D + E > A + B + (C - (E - B))	: เงินขาด
								-- D + E < A + B + (C - (E - B))	: เงินเกิน
	*/
  @Column()
  shsryshiftby?: string; //  		varchar (50)	null,			-- ทำรายการ Shift โดย
  @Column()
  shsryshiftdt?: string; //   		datetime		null,			-- วันที่-เวลา Shift

  @Column({ default: 'N' })
  shsrystatus: string; //  		char (1)		null  default 'N',		-- สถานะรายการ
  /*
  -- 'N' = รายการ Shift Survey ใหม่
								-- //'C' = ยกเลิกรายการ Shift Survey//
								-- 'U' = มีการ Shift Survey แล้ว และ ปรับปรุงรายการ
								-- 'F' = ปิดการขายแล้ว (Link2)
  */

  @Column({ default: 'N' })
  shsry_link: string; //		char (1)		null  default 'N',		-- Status Link To Odoo
}
