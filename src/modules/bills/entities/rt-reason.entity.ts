import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('rt_reason')
export class RtReasonEntity {
  @PrimaryColumn({ type: 'varchar', length: 2 })
  rtrcode: string; // char (2)		not null,		-- [PK] รหัสประเภทการคืน
  @Column({ type: 'varchar', nullable: true })
  rtrdesc: string; // 	varchar (40)	null,		-- ชื่อประเภทการคืน
  @Column({ type: 'date', nullable: true })
  rtrupdate: string; //date		null,		-- วันที่ update
  @Column({ type: 'char', length: 1, nullable: true, default: 'Y' })
  rtractive: string; // char(1)		null default 'Y',	-- สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)
}
