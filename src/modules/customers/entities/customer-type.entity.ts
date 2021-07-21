import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('customer_type')
export class CustomerTypeEntity {
  @PrimaryColumn()
  ctycode: string; // varchar(10) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  ctyname: string; // varchar(40) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  ctyupdate: string; // date DEFAULT NULL,
  @Column({ select: false })
  ctyactive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column({ select: false })
  tblactive: string; // date DEFAULT NULL,
}
