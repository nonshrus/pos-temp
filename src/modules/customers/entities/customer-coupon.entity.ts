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
  @PrimaryColumn({ name: 'cstcode', type: 'varchar', length: 15 })
  customer_code: string;
  @PrimaryColumn({ name: 'couponno', type: 'varchar', length: 16 })
  coupon_no: string;
  @Column({ name: 'billissue', type: 'varchar', length: 20 })
  issue_bill: string;
  @Column({ name: 'billuse', type: 'varchar', length: 20 })
  use_bill?: string;
  @Column({ name: 'couponamt', type: 'decimal', scale: 2, precision: 8 })
  discount: string;
  @Column({ name: 'begdate', type: 'date' })
  begin_date: string;
  @Column({ name: 'expdate', type: 'date' })
  expire_date: string;
  @Column({ name: 'couponstatus', type: 'char', length: 1 })
  status?: string;
}
