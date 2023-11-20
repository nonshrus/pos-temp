export interface IResultQueryIsCustomerMember {
  customer_code: string;
}

export interface IResultQueryPromotionScore {
  // `pro_date` date NOT NULL  'วันที่ [PK]',
  // `pro_desc` varchar(40) DEFAULT NULL COMMENT 'รายละเอียดวันสำคัญ',
  // `pro_buy_rate` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT 'เมื่อซื้อสินค้าครบ xxx บาท',
  // `pro_score_type` char(1) NOT NULL DEFAULT 'M' COMMENT 'ประเภทการให้แต้ม S=Score,M=Multiple Score',
  // `pro_score_rate` decimal(8,2) NOT NULL DEFAULT '0.00' COMMENT 'อัตราแต้มที่ได้',
  // `pro_active` char(1)
  pro_date: string;
  pro_desc: string;
  pro_buy_rate: string;
  pro_score_type: string;
  pro_score_rate: string;
  pro_active: string;
}
