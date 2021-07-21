import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('customer_religion')
export class CustomerReligionEntity {
  @PrimaryColumn()
  crgcode: string; // varchar(10) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  crgname: string; //  varchar(40) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  crgupdate: string; //  date DEFAULT NULL,
  @Column({ select: false })
  crgactive: string; //  char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column({ select: false })
  tblactive: string; //  date DEFAULT NULL,
}
