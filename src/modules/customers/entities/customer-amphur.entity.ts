import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('amphur')
export class CustomerAmphurEntity {
  @PrimaryColumn()
  ampr_code: string; // varchar(15) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  ampr_name: string; // varchar(30) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  prvn_code: string; // varchar(15) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  amprupdate: string; // date DEFAULT NULL,
  @Column({ select: false })
  ampractive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column({ select: false })
  tblactive: string; // date DEFAULT NULL,
}
