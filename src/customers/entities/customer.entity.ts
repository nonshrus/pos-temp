/* eslint-disable prettier/prettier */
/*

   cstcode 		varchar (15)	not null,		-- [PK] รหัสลูกค้า
   title_code		varchar (20)	null,			-- [FK] รหัสคำนำหน้า
   cstname 		varchar (80)	null default '-',		-- ชื่อลูกค้า ("CASH"=ลูกค้าเงินสด (Default), "XXXX"=ลูกค้าอื่นๆ)
   csttype 		varchar (30)	not null,		-- ประเภทลูกค้า (customer type)
    								-- "บุคคลธรรมดา"
    								-- "นิติบุคคล"
    								-- "ชาวต่างชาติ"
    								-- "อื่นๆ"

   cstadd_no 		varchar (80)	null default '-',		-- ที่อยู่ (เลขที่)	*** MODIFY ***
   cstadd_alley 	varchar (40)	null default '-',		-- ที่อยู่ (ซอย)
   cstadd_street 	varchar (45)	null default '-',		-- ที่อยู่ (ถนน)
   cstadd_moo 	varchar (5)	null default '-',		-- ที่อยู่ (หมู่ที่)

   tmbn_code 		varchar (15)	null,			-- [FK] รหัสตำบล
   ampr_code 		varchar (15)	null,			-- [FK] รหัสอำเภอ
   prvn_code		varchar (15)	null,			-- [FK] รหัสจังหวัด
  --
   cstline_type		char (1)	null default '1',		-- [NEW] ประเภท Social Media ('1'=Phone No, '2'=Line ID, '3'=Facebook)
   cstline_code		varchar (50)	null,			-- [NEW] รหัส Social Media (Phone No/Line ID)
   --
   csttel 		varchar (60)	null,			-- โทรศัพท์
   cstfax 		varchar (60)	null,			-- โทรสาร
   cstemail 		varchar (60)	null,			-- Email

   cstcdlimit 		numeric (12,2)	null default 0.00,	-- วงเงินเครดิต
   cstcdterm		integer		null default 30,		-- เงื่อนไขการชำระ
   csttaxid		varchar (20)	null,			-- เลขผู้เสียภาษี
   cstbthd		date		null,			-- วัน/เดือน/ปี เกิด (พ.ศ.)
   --
   cstnationid		varchar (20)	null,			-- เลขบัตรประจำตัวประชาชน
   csttitle_eng		varchar (20)	null,			-- คำนำหน้า (Eng)
   cstname_eng	varchar (80)	null,			-- ชื่อลูกค้า (Eng)
   --
   cstupdate 		date		null,			-- วันที่ Update แลกแต้มล่าสุด  (พ.ศ.)
   cstactive		char (1)	null default 'Y',		-- สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)

   cgrcode 		varchar (10)	null,			-- [FK] กลุ่มลูกค้า (customer_group)
   ctycode 		varchar (10)	null,			-- [FK] รหัสประเภทลูกค้า
   cgdcode 		varchar (10)	null,			-- [FK] รหัสเพศลูกค้า
   crgcode 		varchar (10)	null,			-- [FK] รหัสศาสนาลูกค้า
   copcode 		varchar (10)	null,			-- [FK] รหัสอาชีพลูกค้า
   -- ------------------------------------------------------------------------------------------------------------------------------------------------------------
   owner_code		varchar (15)	null,			-- ลงทะเบียน Member ที่สาขา '^^^' =ลง Online,	*** MODIFY ***
								-- '001','002',..., '999' = ลงตามรหัสสาขา
   -- ------------------------------------------------------------------------------------------------------------------------------------------------------------
   score_aval		integer		null default 0,		-- คะแนนสะสมคงเหลือ
   -- ------------------------------------------------------------------------------------------------------------------------------------------------------------
   cstmemdate		date		null,			-- วันที่เป็นสมาชิก (Member Date)  (พ.ศ.)

*/

export enum customerType {
  'บุคคลธรรมดา',
  'นิติบุคคล',
  'ชาวต่างชาติ',
  'อื่นๆ',
}

// enum socialMedia {
//   '1',
//   '2',
//   '3',
// }

export enum customerActive {
  'Y',
  'N',
}

export class CustomerEntity {
  cstcode: string;          //  not null,		-- [PK] รหัสลูกค้า
  title_code: string;       //  null,			-- [FK] รหัสคำนำหน้า
  cstname: string;          //  null default '-',		-- ชื่อลูกค้า ("CASH"=ลูกค้าเงินสด (Default), "XXXX"=ลูกค้าอื่นๆ)
  csttype: string;          //  not null,		-- ประเภทลูกค้า (customer type)
  /*
                                                -- "บุคคลธรรมดา"
                                                -- "นิติบุคคล"
                                                -- "ชาวต่างชาติ"
                                                -- "อื่นๆ"
  */
  cstadd_no: string;        //  null default '-',		-- ที่อยู่ (เลขที่)	*** MODIFY ***
  cstadd_alley: string;     //  null default '-',		-- ที่อยู่ (ซอย)
  cstadd_street: string;    //  null default '-',		-- ที่อยู่ (ถนน)
  cstadd_moo: string;       //  null default '-',		-- ที่อยู่ (หมู่ที่)

  tmbn_code: string;        //  null,			-- [FK] รหัสตำบล
  ampr_code: string;        //  null,			-- [FK] รหัสอำเภอ
  prvn_code: string;        //  null,			-- [FK] รหัสจังหวัด

  cstline_type: string;     //  null default '1',		-- [NEW] ประเภท Social Media ('1'=Phone No, '2'=Line ID, '3'=Facebook)
  cstline_code: string;     //  null,			-- [NEW] รหัส Social Media (Phone No/Line ID)

  csttel: string;           //  null,			-- โทรศัพท์
  cstfax: string;           //  null,			-- โทรสาร
  cstemail: string;         //  null,			-- Email

  cstcdlimit: number;       //  numeric (12,2)	null default 0.00,	-- วงเงินเครดิต
  cstcdterm: number;        //  integer		null default 30,		-- เงื่อนไขการชำระ
  csttaxid: string;         //  null,			-- เลขผู้เสียภาษี
  cstbthd: string;          //  date    null,			-- วัน/เดือน/ปี เกิด (พ.ศ.)

  cstnationid: string;      //  null,			-- เลขบัตรประจำตัวประชาชน
  csttitle_eng: string;     //  null,			-- คำนำหน้า (Eng)
  cstname_eng: string;      //  null,			-- ชื่อลูกค้า (Eng)

  cstupdate: string;        //  date null,			-- วันที่ Update แลกแต้มล่าสุด  (พ.ศ.)
  cstactive: string;        //  null default 'Y',	-- สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)

  cgrcode?: string;         //  null,	    -- [FK] กลุ่มลูกค้า (customer_group)
  ctycode?: string;         //	null,	    -- [FK] รหัสประเภทลูกค้า
  cgdcode?: string;         // 	null,	    -- [FK] รหัสเพศลูกค้า
  crgcode?: string;         //  null,	    -- [FK] รหัสศาสนาลูกค้า
  copcode?: string;         //  null,	    -- [FK] รหัสอาชีพลูกค้า

  owner_code?: string;      // -- ลงทะเบียน Member ที่สาขา '^^^' =ลง Online,	*** MODIFY ***
  // -- '001','002',..., '999' = ลงตามรหัสสาขา
  score_aval?: number;      //	integer		null default 0,		-- คะแนนสะสมคงเหลือ

  cstmemdate?: string;      //	date		null,			-- วันที่เป็นสมาชิก (Member Date)  (พ.ศ.)
}
