class RtItem {
  iprod: string;
}

export class CreateRTHeaderDto {
  rtno: string; //  			varchar (20) 	null,				-- เลขที่ใบรับคืน/ลดหนี้ (RTwwwc-yymmdd-nnnn)
  rtdate: string; //  		datetime 	null,				-- วันที่ใบรับคืน/ลดหนี้ (yyyy-mm-dd 00:00:00)
  rttype: string; //  		char (1) 	null default '1',			-- ประเภทการขาย (1=ขายสด, 2=ขายเชื่อ)
  cstcode: string; //  		varchar (15) 	null,				-- [FK] รหัสลูกค้า (customer_branch)
  cstbcode: string; // 		varchar (10)	null,				-- [FK] เลขที่สาขาลูกค้า (customer_branch)
  rtremark: string; //  		varchar (80) 	null,				-- หมายเหตุของใบรับคืน/ลดหนี้
  rtamount: string; //  		numeric (12,2) null default 0.00,		-- รวมเงินค่าสินค้า (A)
  rtdisc: string; //  		numeric (8,2) 	null default 0.00,		-- มูลค่าส่วนลด (ต้องเทียบสัดส่วนจาก Invoice เดิม) (B)
  rtafterdisc: string; //  		numeric (12,2) null default 0.00,		-- ยอดหลังหักส่วนลด (C = A - B)
  rtsoamount_org: string; //	numeric (12,2) null default 0.00,		-- มูลค่าสินค้าตามใบกำกับภาษีเดิม (D)
  rtsoamount_act: string; //	numeric (12,2) null default 0.00,		-- มูลค่าสินค้าที่ถูกต้อง (G = D - F)
  rtprodamt: string; //			numeric (12,2) null default 0.00,		-- ผลต่าง (มูลค่าสินค้า) (F = C - E)
  rttax: string; //  		numeric (8,2) 	null default 0.00,		-- ภาษีมูลค่าเพิ่ม VAT (E = (7.00 * C)/107.00))
  rtnetamt: string; //		numeric (12,2) null default 0.00,		-- จำนวนเงินรวมทั้งสิ้น (H = E + F)
  rttotcost: string; //		numeric (12,2) null default 0.00,		-- จำนวนต้นทุนรับคืน
  rttowhs: string; //  		varchar (4) 	null,				-- คลังที่ขาย

  rtsono: string; //		varchar (20) 	null,				-- เลขที่ใบบิลอย่างย่อ vat (bl_header.sono)
  rtsodate: string; //		datetime	null,				-- วันที่ใบบิลอย่างย่อ vat (bl_header.sodate)

  rtstatus: string; //  		char (1) 	null default 'N',			-- สถานะเอกสาร (N=New, C=Cancel, U=Update)

  rtuname: string; //  		varchar (10) 	null,				-- ชื่อผู้ทำรายการ
  rttime: string; //  		time 		null default '00:00:00',		-- เวลาที่ทำรายการ ("hh:mm:dd")
  rth_link: string; //

  pos_no: string; // หมายเลขเครื่องขาย
  warehouse_code: string; // สาขาที่ขาย


  items: RtItem[];
}
