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
  @PrimaryColumn({ name: 'cpid', type: 'int' })
  id: number;
  @Column({ name: 'cpfamt', type: 'decimal', precision: 10, scale: 2 })
  from: string;
  @Column({ name: 'cptamt', type: 'decimal', precision: 10, scale: 2 })
  to: string;
  @Column({ name: 'cpdisc', type: 'int', default: 0 })
  discount: number;
  @Column({ name: 'cpactive', type: 'char', length: 1 })
  active: string;
}
