/*
pro_date ;		-- แฟ้มข้อมูล วัน-เวลาจัด Promotion

*/

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('pro_date')
export class PromotionDateEntity {
  @PrimaryColumn({ type: 'varchar', length: 4 })
  pdwhs: string; //		varchar (4)	not  null,		-- [PK] รหัสคลัง
  @Column({ type: 'date' })
  pdfdate: string; //		date		null,		-- วันที่เริ่มจัด Promotion
  @Column({ type: 'time' })
  pdftime: string; //		time		null,		-- เวลาที่เริ่มจัด Promotion
  @Column({ type: 'date' })
  pdtdate: string; //		date		null,		-- วันที่สิ้นสุดจัด Promotion
  @Column({ type: 'time' })
  pdttime: string; //		time		null,		-- เวลาที่สิ้นสุดจัด Promotion
}
