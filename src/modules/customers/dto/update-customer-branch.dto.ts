export class UpdateCustomerBranchDto {
  cstcode: string; // [PK] รหัสลูกค้า
  cstbcode: string; // [PK] เลขที่สาขา "00000", "00001"
  cstbname?: string; // ชื่อสาขา
  cstbadd_no?: string; // ที่อยู่ (เลขที่)
  cstbadd_alley?: string; // ที่อยู่ (ซอย)
  cstbadd_street?: string; // ที่อยู่ (ถนน)
  cstbadd_moo?: string; // ที่อยู่ (หมู่ที่)
  tmbn_code?: string; // [FK] รหัสตำบล
  ampr_code?: string; // [FK] รหัสอำเภอ
  prvn_code?: string; // [FK] รหัสจังหวัด
  cstbtel?: string; // โทรศัพท์สาขาลูกค้า
  cstbactive?: string; //	สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)
}
