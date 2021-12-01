import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_type')
export class ItemTypeEntity {
  @PrimaryColumn()
  itycode: string; //varchar(10) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  itydesc: string; // varchar(50) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  ityupdate: string; // date COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  ityactive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column()
  tblactive: string; // date DEFAULT NULL,
}
