import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_unit')
export class ItemUnitEntity {
  @PrimaryColumn()
  untcode: string; // varchar(10) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  untdesc: string; // varchar(15) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  untupdate: string; // date DEFAULT NULL,
  @Column({ select: false })
  untactive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',

  @Column({ select: false })
  tblactive: string; // date DEFAULT NULL,
}
