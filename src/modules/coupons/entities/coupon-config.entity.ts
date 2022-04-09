import { Column, Entity, PrimaryColumn } from 'typeorm';

/**
 *
  `coupon_expire`
  `cepno` char(3) COLLATE utf8_unicode_ci NOT NULL,
  `cepbegdate` date DEFAULT NULL,
  `cepexpire` date DEFAULT NULL,
  `cepminbuy` decimal(10,2) DEFAULT '0.00',
  PRIMARY KEY (`cepno`)
 */

@Entity('coupon_expire')
export class CouponConfigEntity {
  @PrimaryColumn({ name: 'cepno', type: 'char', length: 3 })
  no: string;
  @Column({ name: 'cepbegdate', type: 'date' })
  begin_date: string;
  @Column({ name: 'cepexpire', type: 'date' })
  expire_date: string;
  @Column({ name: 'cepminbuy', type: 'decimal', precision: 10, scale: 2 })
  min_buy: string;
  @Column({ name: 'cependcreate', type: 'date' })
  end_create_date: string;
}
