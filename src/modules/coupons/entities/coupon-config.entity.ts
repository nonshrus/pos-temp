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
  @PrimaryColumn('cepno')
  no: string;
  @Column('cepbegdate')
  begin_date: string;
  @Column('cepexpire')
  expire_date: string;
  @Column('cepminbuy')
  min_buy: string;
}
