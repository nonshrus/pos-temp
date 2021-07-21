import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('province')
export class CustomerProvinceEntity {
  @PrimaryColumn()
  prvn_code: string; // varchar(15) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  prvn_name: string; // varchar(30) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  prvnupdate: string; // date DEFAULT NULL,
  @Column({ select: false })
  prvnactive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column({ select: false })
  tblactive: string; // date DEFAULT NULL,
}
