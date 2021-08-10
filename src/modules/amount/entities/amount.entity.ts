import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('amn')
export class AmountEntity {
@PrimaryColumn()
  amncode: string; // varchar(15) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  amndesc: string; // varchar(30) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  amnrate: number; // varchar(15) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  tblactive: Date; // date DEFAULT NULL,
}
