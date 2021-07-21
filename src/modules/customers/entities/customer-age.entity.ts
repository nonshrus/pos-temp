import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('customer_age')
export class CustomerAgeEntity {
  @PrimaryColumn()
  agecode: string; // varchar(10) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  agename: string; // varchar(40) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  ageupdate: string; // date DEFAULT NULL,
  @Column({ select: false })
  ageactive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
}
