import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('title')
export class CustomerTitleEntity {
  @PrimaryColumn()
  title_code: string; // varchar(20) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  title_prefix: string; //  varchar(30) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  title_subfix: string; //  varchar(30) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  titleupdate: string; //  date DEFAULT NULL,
  @Column({ select: false })
  titleactive: string; //  char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column({ select: false })
  tblactive: string; //  date DEFAULT NULL,
}
