import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('customer_group')
export class CustomerGroupEntity {
  @PrimaryColumn()
  cgrcode: string; // varchar(10) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  cgrname: string; // varchar(40) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  cgrupdate: string; // date DEFAULT NULL,
  @Column({ select: false })
  cgractive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column({ select: false })
  tblactive: string; // date DEFAULT NULL,
}
