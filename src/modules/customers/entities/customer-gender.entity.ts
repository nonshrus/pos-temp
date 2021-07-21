import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('customer_gender')
export class CustomerGenderEntity {
  @PrimaryColumn()
  cgdcode: string; // varchar(10) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  cgdname: string; // varchar(40) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  cgdupdate: string; // date DEFAULT NULL,
  @Column({ select: false })
  cgdactive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column({ select: false })
  tblactive: string; // date DEFAULT NULL,
}
