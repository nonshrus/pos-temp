import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_brand')
export class ItemBrandEntity {
  @PrimaryColumn()
  brncode: string; //varchar(15) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  brndesc: string; // varchar(50) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column({ select: false })
  brnupdate: string; // date DEFAULT NULL,
  @Column({ select: false })
  brnactive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column({ select: false })
  tblactive: string; // date DEFAULT NULL,
}
