import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('tambon')
export class TambonEntity {
  @PrimaryColumn()
  tmbn_code: string; // varchar(15) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  tmbn_name: string; // varchar(30) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  tmbn_zipcode: string; // varchar(15) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  ampr_code: string; // varchar(15) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  tmbnupdate: string; // date DEFAULT NULL,
  @Column()
  tmbnactive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column()
  tblactive: string; // date DEFAULT NULL,
}
