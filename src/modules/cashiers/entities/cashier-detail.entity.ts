import { Column, Entity, PrimaryColumn } from 'typeorm';

/*
  แฟ้มข้อมูล CCF Cashier Detail
  CONSTRAINT pk_whsdd_ccfd PRIMARY KEY  ( ccfdwhs, ccfdyyyy, ccfdmm, ccfddd, ccfdcashno, ccfdseqno )
*/
@Entity('whsdd_ccfd')
export class CashierDetailEntity {
  @PrimaryColumn()
  ccfdwhs: string; //   		varchar (4)	not  null,			-- [PK] รหัสคลัง ("001", "002", )
  @PrimaryColumn()
  ccfdyyyy: string; //   		char (4)		not  null,			-- [PK] ปีทำรายการ ("2018", "2019")
  @PrimaryColumn()
  ccfdmm: string; //   		char (2)		not  null,			-- [PK] เดือนทำรายการ ("01", "02", .., "12")
  @PrimaryColumn()
  ccfddd: string; //   		char (2)		not  null,			-- [PK] วันที่ทำรายการ ("01", "02", .., "31")
  @PrimaryColumn()
  ccfdcashno: string; //   		char (2)		not  null,			-- [PK] Cashier ลำดับที่ ("01", "02", )
  @PrimaryColumn()
  ccfdseqno: string; //   		char (2)		not  null,			-- [PK] ครั้งที่ดึงเงิน ("01", "02", )

  @Column({ default: 0.0 })
  ccfdamtpick?: number; //   		numeric (10,2)	null  default '0.00',		-- จำนวนเงินที่ดึงครั้งนี้
  @Column()
  ccfduid?: string; //  		varchar (10)	null,			-- รหัสผู้ทำรายการดึงเงิน
  @Column()
  ccfdpickby?: string; //  		varchar (50)	null,			-- ทำรายการดึงเงินโดย
  @Column()
  ccfdpickdt?: string; // 		datetime		null,			-- วันที่-เวลาดึงเงิน

  @Column({ default: 'N' })
  ccfdstatus: string; //  		char (1)		null  default 'N',		-- สถานะรายการ
  /**
   *
   *  -- 'N' = รายการดึงเงินใหม่
      -- 'C' = ยกเลิกรายการดึงเงิน
      -- 'U' = มีการดึงเงินแล้ว และ ปรับปรุงรายการ
      -- 'F' = ปิดการขายแล้ว (Link2)
   */

  @Column({ default: 'N' })
  ccfd_link: string; //	char (1)		null  default 'N',		-- Status Link To Odoo
}
