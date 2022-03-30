/*
pro_date ;		-- แฟ้มข้อมูล วัน-เวลาจัด Promotion

*/

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('pro_date')
export class PromotionDateEntityV2 {
  @PrimaryColumn({ name: 'pdwhs', type: 'varchar', length: 4 })
  warehouse_code: string; //		varchar (4)	not  null,		-- [PK] รหัสคลัง
  @Column({ name: 'pdfdate', type: 'date' })
  start_date: string; //		date		null,		-- วันที่เริ่มจัด Promotion
  @Column({ name: 'pdftime', type: 'time' })
  start_time: string; //		time		null,		-- เวลาที่เริ่มจัด Promotion
  @Column({ name: 'pdtdate', type: 'date' })
  end_date: string; //		date		null,		-- วันที่สิ้นสุดจัด Promotion
  @Column({ name: 'pdttime', type: 'time' })
  end_time: string; //		time		null,		-- เวลาที่สิ้นสุดจัด Promotion
}
