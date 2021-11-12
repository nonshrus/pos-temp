/*
pro_rate ;	-- แฟ้มข้อมูล ตารางอัตราแลกซื้อ
*/

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('pro_rate')
export class PromotionRateEntity {
  @PrimaryColumn()
  prwhs: string; //		varchar (4)	not  null,		-- [PK] รหัสคลัง
  @PrimaryColumn()
  prno: string; //		date		null,		-- วันที่เริ่มจัด Promotion
  @Column()
  prfamt: string; //		time		null,		-- เวลาที่เริ่มจัด Promotion
  @Column()
  prtamt: string; //		date		null,		-- วันที่สิ้นสุดจัด Promotion
  @Column()
  prqty: string; //		time		null,		-- เวลาที่สิ้นสุดจัด Promotion
  @Column()
  tblactive: string; //		time		null,		-- เวลาที่สิ้นสุดจัด Promotion
}
