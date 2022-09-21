import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('configuration')
export class ConfigurationEntity {
  @PrimaryColumn()
  con_code: string; //char(4) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  con_print_inv: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column()
  score_start_mem: number; // int(11) DEFAULT '160',
  @Column()
  score_transfer_payment: number; // int(11) DEFAULT '20',
  @Column()
  score_from_baht: number; // decimal(5,2) DEFAULT '25.00',
  @Column()
  perc_baht_score: number; // decimal(6,3) DEFAULT '0.125',
  @Column()
  item_return_day: number; // int(11) DEFAULT '7',
  @Column()
  item_promotion_return_status: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column()
  perc_disc_item: number; // decimal(5,2) DEFAULT '10.00',
  @Column()
  perc_disc_bill: number; //decimal(5,2) DEFAULT '5.00',
  @Column()
  con_rest_bill: string; //char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column()
  bill_can_use_score: number; //decimal(6,2) DEFAULT '200.00',
  @Column()
  emp_get_multi_score: number; // int(11) DEFAULT '2',
  @Column()
  mem_reset_interval_day: number; // int(11) DEFAULT '365',
  @Column()
  mem_recommend_score: number; // int(11) DEFAULT '160',
}
