export class UpdateCustomerDto {
  cstcode: string; //  [PK] รหัสลูกค้า
  title_code: string; //  [FK] รหัสคำนำหน้า
  cstname: string; //  ชื่อลูกค้า ("CASH"=ลูกค้าเงินสด (Default), "XXXX"=ลูกค้าอื่นๆ)
  csttype: string; //  ประเภทลูกค้า (customer type)
  /*
                                                -- "บุคคลธรรมดา"
                                                -- "นิติบุคคล"
                                                -- "ชาวต่างชาติ"
                                                -- "อื่นๆ"
  */

  cstadd_no: string; //  ที่อยู่ (เลขที่)	*** MODIFY ***
  cstadd_alley: string; //  ที่อยู่ (ซอย)
  cstadd_street: string; //  ที่อยู่ (ถนน)
  cstadd_moo: string; //  ที่อยู่ (หมู่ที่)
  tmbn_code?: string; //  [FK] รหัสตำบล
  ampr_code?: string; //  [FK] รหัสอำเภอ
  prvn_code?: string; //  [FK] รหัสจังหวัด
  cstline_type?: string; //  [NEW] ประเภท Social Media ('1'=Phone No, '2'=Line ID, '3'=Facebook)
  cstline_code?: string; //  [NEW] รหัส Social Media (Phone No/Line ID)
  csttel?: string; //  โทรศัพท์
  cstfax?: string; //  โทรสาร
  cstemail?: string; //  Email
  cstcdlimit: number; //  วงเงินเครดิต
  cstcdterm: number; //  เงื่อนไขการชำระ
  csttaxid?: string; //  เลขผู้เสียภาษี
  cstbthd?: string; //  วัน/เดือน/ปี เกิด (พ.ศ.)
  cstnationid?: string; //  เลขบัตรประจำตัวประชาชน
  csttitle_eng?: string; // คำนำหน้า (Eng)
  cstname_eng?: string; //  ชื่อลูกค้า (Eng)
  cstactive?: string; // สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)
  cgrcode?: string; //  [FK] กลุ่มลูกค้า (customer_group)
  ctycode?: string; // [FK] รหัสประเภทลูกค้า
  cgdcode?: string; // 	[FK] รหัสเพศลูกค้า
  crgcode?: string; //  [FK] รหัสศาสนาลูกค้า
  copcode?: string; //   [FK] รหัสอาชีพลูกค้า
  score_aval?: number; //	คะแนนสะสมคงเหลือ
  ref_mem_code?: string; // รหัสอ้างอิน
}
