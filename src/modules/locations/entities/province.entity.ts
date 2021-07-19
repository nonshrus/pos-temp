import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('province')
export class ProvinceEntity {
  @PrimaryColumn()
  prvn_code: string; // varchar(15) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  prvn_name: string; // varchar(30) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  prvnupdate: string; // date DEFAULT NULL,
  @Column()
  prvnactive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column()
  tblactive: string; // date DEFAULT NULL,
}
