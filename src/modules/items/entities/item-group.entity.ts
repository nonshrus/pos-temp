import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_group')
export class ItemGroupEntity {
  @PrimaryColumn()
  igrcode: string; //varchar(15) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  igrdesc: string; // varchar(50) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  itycode: string; // varchar(10) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  igrupdate: string; // date DEFAULT NULL,
  @Column({ select: false })
  igractive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column({ select: false })
  tblactive: string; // date DEFAULT NULL,
}
