import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('tambon')
export class CustomerTambonEntity {
  @PrimaryColumn()
  tmbn_code: string; // varchar(15) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  tmbn_name: string; // varchar(30) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  tmbn_zipcode: string; // varchar(15) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  ampr_code: string; // varchar(15) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  tmbnupdate: string; // date DEFAULT NULL,
  @Column({ select: false })
  tmbnactive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column({ select: false })
  tblactive: string; // date DEFAULT NULL,
}
