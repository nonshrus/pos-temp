/**
 * `discount_bill_period`
  `dbpcode` char(3) COLLATE utf8_unicode_ci NOT NULL,
  `dbpbegdate` date DEFAULT NULL,
  `dbpenddate` date DEFAULT NULL,
  `dbpminbuy` decimal(10,2) DEFAULT '0.00',
  PRIMARY KEY (`dbpcode`)

  กิจกรรมจับไข่
 */

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('discount_bill_period')
export class EventDiscountSpacialEntity {
  @PrimaryColumn({ name: 'dbpcode', type: 'char', length: 3 })
  code: string;
  @Column({ name: 'dbpbegdate', type: 'date' })
  begin_date: string;
  @Column({ name: 'dbpenddate', type: 'date' })
  end_date: string;
  @Column({ name: 'dbpminbuy', type: 'decimal', precision: 10, scale: 2 })
  min_buy: string;
}
