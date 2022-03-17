/**
 * `discount_bill_period`
  `dbpcode` char(3) COLLATE utf8_unicode_ci NOT NULL,
  `dbpbegdate` date DEFAULT NULL,
  `dbpenddate` date DEFAULT NULL,
  `dbpminbuy` decimal(10,2) DEFAULT '0.00',
  PRIMARY KEY (`dbpcode`)
 */

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('discount_bill_period')
export class EventDiscountSpacialEntity {
  @PrimaryColumn('dbpcode')
  code: string;
  @Column('dbpbegdate')
  begin_date: string;
  @Column('dbpenddate')
  end_date: string;
  @Column('dbpminbuy')
  min_buy: string;
}
