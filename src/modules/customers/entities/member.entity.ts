import { Column, Entity, PrimaryColumn } from 'typeorm';

// TODO: experimental member entity for next version member

export enum MemberStatus {
  'N', // not  is member
  'Y', // is member
  'R', // member is accept policy
}

@Entity('customer')
export class MemberEntity {
  @PrimaryColumn({ name: 'cstcode' })
  member_code: string; //  varchar (15)	not null,		-- [PK] รหัสลูกค้า
  @Column({ name: 'title_code' })
  title_code: string; //  varchar (20)	null,			-- [FK] รหัสคำนำหน้า
  @Column({ name: 'cstname', default: '-' })
  name: string; //  varchar (80)	null default '-',		-- ชื่อลูกค้า ("CASH"=ลูกค้าเงินสด (Default), "XXXX"=ลูกค้าอื่นๆ)
  @Column({ name: 'csttype' })
  member_type: string; //  varchar (30)	not null,		-- ประเภทลูกค้า (customer type)
  /*
                                                -- "บุคคลธรรมดา"
                                                -- "นิติบุคคล"
                                                -- "ชาวต่างชาติ"
                                                -- "อื่นๆ"
  */
  @Column({ default: '-' })
  cstadd_no: string; //  varchar (80)	null default '-',		-- ที่อยู่ (เลขที่)	*** MODIFY ***
  @Column({ default: '-' })
  cstadd_alley: string; //  varchar (40)	null default '-',		-- ที่อยู่ (ซอย)
  @Column({ default: '-' })
  cstadd_street: string; //  varchar (45)	null default '-',		-- ที่อยู่ (ถนน)
  @Column({ default: '-' })
  cstadd_moo: string; //  varchar (5)	null default '-',		-- ที่อยู่ (หมู่ที่)

  @Column()
  tmbn_code?: string; //  varchar (15)	null,			-- [FK] รหัสตำบล
  @Column()
  ampr_code?: string; //  varchar (15)	null,			-- [FK] รหัสอำเภอ
  @Column()
  prvn_code?: string; //  varchar (15)	null,			-- [FK] รหัสจังหวัด

  @Column({ default: '1' })
  cstline_type?: string; //  char (1)	null default '1',		-- [NEW] ประเภท Social Media ('1'=Phone No, '2'=Line ID, '3'=Facebook)
  @Column()
  cstline_code?: string; //  varchar (50)	null,			-- [NEW] รหัส Social Media (Phone No/Line ID)

  @Column()
  csttel?: string; //  varchar (60)	null,			-- โทรศัพท์
  @Column()
  cstfax?: string; //  varchar (60)	null,			-- โทรสาร
  @Column()
  cstemail?: string; //  varchar (60)	null,			-- Email

  @Column({ default: 0.0 })
  cstcdlimit: number; //  numeric (12,2)	null default 0.00,	-- วงเงินเครดิต
  @Column({ default: 30 })
  cstcdterm: number; //  integer		null default 30,		-- เงื่อนไขการชำระ
  @Column()
  csttaxid?: string; //  varchar (20)	null,			-- เลขผู้เสียภาษี
  @Column()
  cstbthd?: string; //  date    null,			-- วัน/เดือน/ปี เกิด (พ.ศ.)

  @Column()
  cstnationid?: string; //  varchar (20)	null,			-- เลขบัตรประจำตัวประชาชน
  @Column()
  csttitle_eng?: string; //  varchar (20)	null,			-- คำนำหน้า (Eng)
  @Column()
  cstname_eng?: string; //  varchar (80)	null,			-- ชื่อลูกค้า (Eng)

  @Column()
  cstupdate?: string; //  date null,			-- วันที่ Update แลกแต้มล่าสุด  (พ.ศ.)
  @Column({ default: 'Y' })
  cstactive?: string; //  null default 'Y',	-- สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)

  @Column()
  cgrcode?: string; //  varchar (10)	null,			-- [FK] กลุ่มลูกค้า (customer_group)
  @Column()
  ctycode?: string; //	varchar (10)	null,			-- [FK] รหัสประเภทลูกค้า
  @Column()
  cgdcode?: string; // 	varchar (10)	null,			-- [FK] รหัสเพศลูกค้า
  @Column()
  crgcode?: string; //  varchar (10)	null,			-- [FK] รหัสศาสนาลูกค้า
  @Column()
  copcode?: string; //  varchar (10)	null,			-- [FK] รหัสอาชีพลูกค้า
}
