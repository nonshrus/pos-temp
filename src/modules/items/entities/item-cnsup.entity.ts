import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_cnsup')
export class ItemCnsupEntity {
  @PrimaryColumn()
  cncode: string; // varchar(5) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  cndesc: string; // varchar(40) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  cnupdate: string; // date DEFAULT NULL,
  @Column({ select: false })
  cnactive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
}
