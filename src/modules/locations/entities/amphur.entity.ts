import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('amphur')
export class AmphurEntity {
  @PrimaryColumn()
  ampr_code: string; // varchar(15) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  ampr_name: string; // varchar(30) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  prvn_code: string; // varchar(15) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  amprupdate: string; // date DEFAULT NULL,
  @Column()
  ampractive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column()
  tblactive: string; // date DEFAULT NULL,
}
