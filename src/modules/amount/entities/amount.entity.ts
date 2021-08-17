import { Column, Entity, PrimaryColumn } from 'typeorm';

/*
amncode	char(2)		not null,		-- [PK] รหัสเงินทอน
amndesc	varchar(15)	null,		-- รายละเอียดเงินทอน
amnrate	numeric(10,2)	null default 1.00,	-- อัตราส่วน/1 บาท
tblactive	date		null,		-- Update Date
*/
@Entity('amn')
export class AmountEntity {
  @PrimaryColumn()
  amncode: string; // varchar(15) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  amndesc: string; // varchar(30) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  amnrate: number; // varchar(15) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  tblactive: Date; // date DEFAULT NULL,
}
