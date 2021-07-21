import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('customer_occupation')
export class CustomerOccupationEntity {
  @PrimaryColumn()
  copcode: string; // varchar(10) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  copname: string; // varchar(40) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  copupdate: string; // date DEFAULT NULL,
  @Column({ select: false })
  copactive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column({ select: false })
  tblactive: string; // date DEFAULT NULL,
}
