import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('whsdd')
export class CashierReceiveEntity {
  @PrimaryColumn()
  whsddno: string;		//varchar (4)	not  null,			-- [PK] รหัสคลัง ("001", "002", )
  @PrimaryColumn()
  whsddyyyy: string;		//char (4)		not  null,			-- [PK] ปีทำรายการ ("2018", "2019")
  @PrimaryColumn()
  whsddmm: string;		//char (2)		not  null,			-- [PK] เดือนทำรายการ ("01", "02", .., "12")
  @PrimaryColumn()
  whsdddd: string;		//char (2)		not  null,			-- [PK] วันรายการ ("01", "02", .., "31")
  @Column()
  whsddptar: number; 		//numeric (12,2) 	null  default 0.00,		-- มูลค่าเป้าการขาย
  @Column()
  whsddpact: number;  		//numeric (12,2) 	null  default 0.00,		-- มูลค่าขายจริง (จากปิดการขาย) 
  @Column()
  whsddpact_cash: number;  		//numeric (12,2) 	null  default 0.00,		-- มูลค่าขายจริง cash (จากปิดการขาย) 
  @Column()
  whsddpamount: number; 		//numeric (12,2) 	null default 0.00,		-- มูลค่ารวม
  @Column()
  whsddpdisc: number;  		//numeric (10,2) 	null default 0.00,		-- มูลค่าส่วนลดท้ายบิล (ส่วนลดเป็นบาท)
  @Column()
  whsddpafterdisc: number;  		//numeric (12,2) 	null default 0.00,		-- มูลค่าหลังส่วนลด
  @Column()
  whsddpprodamt: number;		//numeric (12,2) 	null default 0.00,		-- มูลค่าสินค้า
  @Column()
  whsddptax: number;  		//numeric (10,2) 	null default 0.00,		-- ภาษีมูลค่าเพิ่ม
  @Column()
  whsddpnetamt: number;  		//numeric (12,2) 	null default 0.00,		-- มูลค่าสุทธิขายคอมฯ (sonetamt = มูลค่าสินค้า + ภาษีมูลค่าเพิ่ม) (cash + credit + Transfer)
  @Column()
  whsddpnetcost: number;		//numeric (12,2) 	null default 0.00,		-- มูลค่าสุทธิขายคอมฯ  ต้นทุน
  @Column()
  whsddpnetamtonline: number; 	//numeric (12,2) 	null default 0.00,		-- มูลค่าสุทธิขายคอมฯ Online (จากระบบ POS) (cash + credit + Transfer)	 
  @Column()
  whsddpnetamt_cash: number; 	//numeric (12,2) 	null  default 0.00,		-- มูลค่าขายคอมฯ (C=Cash)
  @Column()
  whsddpnetamt_credit: number;	//numeric (12,2) 	null  default 0.00,		-- มูลค่าขายคอมฯ (D=Credit Card)
  @Column()
  whsddpnetamt_transfer: number;	//numeric (12,2) 	null  default 0.00,		-- มูลค่าขายคอมฯ (T=Transfer)
  @Column()
  whsddprct: number; 		//numeric (12,2) 	null  default 0.00,		-- มูลค่ารับคืนคอมฯ (จากระบบ POS)
  @Column()
  whsddprctcost: number;		//numeric (12,2) 	null  default 0.00,		-- มูลค่ารับคืนคอมฯ ต้นทุน(จากระบบ POS)
  @Column()
  whsddprctonline: number; 		//numeric (12,2) 	null  default 0.00,		-- มูลค่ารับคืนคอมฯ Online (จากระบบ POS)
  @Column()
  whsddtotdoc: number;		//integer		null  default 0, 		-- จำนวนบิลประจำวัน
  @Column()
  whsddtrnbank: number;  		//numeric (12,2) 	null  default 0.00,		-- มูลค่าเงินสด ที่โอนให้แผนกบัญชี
  @Column()
  whsddstatus: string;		//char (1)		null  default 'N',		-- สถานะ
              // -- 'N' = เปิดรายการขาย
               //-- 'U' = ปิดการขายแล้ว (Link1)
               //-- 'F' = โอนเงินให้บัญชีแล้ว (Link2)
  @Column()
  whsdddate: string;  		//datetime		null,			-- วันที่รายการ
  @Column()
  whsdd_link: string;		//char (1)		null  default 'N',		-- Status Link To Odoo
}
