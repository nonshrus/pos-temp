/*
pro_rate ;	-- แฟ้มข้อมูล ตารางอัตราแลกซื้อ
*/

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('pro_rate')
export class PromotionRateEntity {
  @PrimaryColumn()
  prwhs: string; //		varchar (4)	not  null,		-- [PK] รหัสคลัง
  @Column('date')
  pdfdate: string; //		date		null,		-- วันที่เริ่มจัด Promotion
  @Column('time')
  pdftime: string; //		time		null,		-- เวลาที่เริ่มจัด Promotion
  @Column('date')
  pdtdate: string; //		date		null,		-- วันที่สิ้นสุดจัด Promotion
  @Column('time')
  pdttime: string; //		time		null,		-- เวลาที่สิ้นสุดจัด Promotion
}
