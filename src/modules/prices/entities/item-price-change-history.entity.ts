/**
 * CREATE TABLE `item_price_change_history` (
  `ipch_pid` bigint(20) NOT NULL AUTO_INCREMENT,
  `ipch_iprod` varchar(20) COLLATE utf8_unicode_ci DEFAULT NULL,
  `ipch_idesc` varchar(150) COLLATE utf8_unicode_ci DEFAULT NULL,
  `ipch_update` datetime DEFAULT NULL,
  `ipch_old_price` decimal(10,2) DEFAULT '0.00',
  `ipch_new_price` decimal(10,2) DEFAULT '0.00',
  `ipch_old_cost` decimal(10,2) DEFAULT '0.00',
  `ipch_new_cost` decimal(10,2) DEFAULT '0.00',
  `ipch_status` char(1) COLLATE utf8_unicode_ci DEFAULT 'N',
 */

import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_price_change_history')
export class ItemPriceChangeHistory {
  @PrimaryColumn({ name: 'ipch_pid' })
  item_price_id: number; // `ipch_pid` bigint(20) NOT NULL AUTO_INCREMENT,
  @Column({ name: 'ipch_iprod', type: 'varchar', length: 20 })
  barcode: string; // `ipch_iprod` varchar(20) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ name: 'ipch_idesc', type: 'varchar', length: 150 })
  product_name: string; // `ipch_idesc` varchar(150) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ name: 'ipch_update', type: 'datetime' })
  last_update: Date; // `ipch_update` datetime DEFAULT NULL,
  @Column({ name: 'ipch_old_price', type: 'decimal', precision: 10, scale: 2 })
  old_price: string; // `ipch_old_price` decimal(10,2) DEFAULT '0.00',
  @Column({ name: 'ipch_new_price', type: 'decimal', precision: 10, scale: 2 })
  new_price: string; // `ipch_new_price` decimal(10,2) DEFAULT '0.00',
  @Column({ name: 'ipch_old_cost', type: 'decimal', precision: 10, scale: 2 })
  old_cost: string; // `ipch_old_cost` decimal(10,2) DEFAULT '0.00',
  @Column({ name: 'ipch_new_cost', type: 'decimal', precision: 10, scale: 2 })
  new_cost: string; // `ipch_new_cost` decimal(10,2) DEFAULT '0.00',
  @Column({ name: 'ipch_status', type: 'char', length: 1 })
  status: string; // `ipch_status` char(1) COLLATE utf8_unicode_ci DEFAULT 'N',
}
