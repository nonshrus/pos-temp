import { Column, Entity, PrimaryColumn } from 'typeorm';

/**
 * coupon
  `cpid` int(11) NOT NULL AUTO_INCREMENT,
  `cpfamt` decimal(10,2) DEFAULT '0.00',
  `cptamt` decimal(10,2) DEFAULT '0.00',
  `cpdisc` int(11) DEFAULT '0',
  `cpactive` char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  PRIMARY KEY (`cpid`)
 */

@Entity('coupon')
export class CouponRateEntity {
  @PrimaryColumn('cpid')
  id: number;
  @Column('cpfamt')
  from: string;
  @Column('cptamt')
  to: string;
  @Column('cpdisc')
  discount: number;
  @Column('cpactive')
  active: string;
}
