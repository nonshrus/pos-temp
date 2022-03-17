/**
    `cstcode` varchar(15) COLLATE utf8_unicode_ci NOT NULL,
    `couponno` varchar(16) COLLATE utf8_unicode_ci NOT NULL,
    `billissue` varchar(20) COLLATE utf8_unicode_ci DEFAULT NULL,
    `billuse` varchar(20) COLLATE utf8_unicode_ci DEFAULT NULL,
    `couponamt` decimal(8,2) DEFAULT '0.00',
    `begdate` date DEFAULT NULL,
    `expdate` date DEFAULT NULL,
    `couponstatus` char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
    PRIMARY KEY (`cstcode`,`couponno`)
   */

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('customer_coupon')
export class CustomerCouponEntity {
  @PrimaryColumn('cstcode')
  customer_code: string;
  @PrimaryColumn('couponno')
  coupon_no: string;
  @Column('billissue')
  issue_bill: string;
  @Column('billuse')
  use_bill: string;
  @Column('couponamt')
  discount: string;
  @Column('begdate')
  begin_date: string;
  @Column('expdate')
  expire_date: string;
  @Column('couponstatus')
  status: string;
}
