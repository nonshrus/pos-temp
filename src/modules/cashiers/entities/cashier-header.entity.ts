import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('whsdd_ccfh')
export class CashierHeaderEntity {
  @PrimaryColumn()
  ccfhwhs: string; //  		varchar (4)	not null,		-- [PK] รหัสคลัง ("001",)
  @PrimaryColumn()
  ccfhyyyy: string; // 		char (4)		not  null,			-- [PK] ปีทำรายการ ("2018",)
  @PrimaryColumn()
  ccfhmm: string; // 		char (2)		not  null,			-- [PK] เดือนทำรายการ ("01", "02", .., "12")
  @PrimaryColumn()
  ccfhdd: string; // 	char (2)		not  null,			-- [PK] วันที่ทำรายการ ("01", "02", .., "31")
  @PrimaryColumn()
  ccfhcashno: string; // 	char (2)		not  null,			-- [PK] Cashier ลำดับที่ ("01", "02", )
  @Column()
  ccfhdate: Date; // 	Date		not  null,			-- วันที่-เวลาปิดการขาย 2021-07-02 0:00:00

  @Column()
  ccfhuid: string; // 	varchar (10)	null,			-- User Id. (รหัสพนักงาน = "61001")
  @Column()
  ccfhuname: string; // 		varchar (50)	null,			-- ชื่อผู้ทำรายการ

  @Column()
  ccfhamtchng_resve: number; //		numeric (10,2)	null  default 0.00,		-- จำนวนเงินสำรองทอน
  @Column()
  ccfhamtchng: number; //		numeric (10,2)	null  default 0.00,		-- จำนวนเงินทอน
  @Column()
  ccfhamtpick: number; //		numeric (10,2)	null  default 0.00,		-- จำนวนเงินที่ดึง
  @Column()
  ccfhamtclose: number; //		numeric (10,2)	null  default 0.00,		-- จำนวนเงินปิดการขาย
  @Column()
  ccfhamtcom: number; //		numeric (10,2)	null  default 0.00,		-- จำนวนเงินที่ขายจากระบบ (Cash)
  @Column()
  ccfhamtcom_noncash: number; //		numeric (10,2)	null  default 0.00,		-- จำนวนเงินที่ขายจากระบบ (Credit, Transfer)
  @Column()
  ccfhrtnetamt_com: number; // 	numeric (10,2)	null  default 0.00,		-- จำนวนเงินที่คืนจากระบบ (rt_header.rtnetamt)

  @Column()
  ccfhcloseby: string; //	  varchar (50)	null,			-- ชื่อผู้ปิดการขาด
  @Column()
  ccfhclosedt: Date; //		datetime		null,			-- วันที่-เวลาปิดการขาย

  @Column()
  ccfhstatus: string; //		char (1)		null  default 'N',		-- สถานะรายการ
                      //-- 'N' = Cashier ใหม่
                      //-- 'C' = ยกเลิก Cashier
                      //-- 'U' = มีการดึงเงินแล้ว และ ปรับปรุงรายการ
                      //-- 'F' = ปิดการขายแล้ว (รวม Link1, Link2, Li nk3)

  @Column()
  ccfh_link: string; //	char (1)		null  default 'N',		-- Status Link To Odoo
  
}
