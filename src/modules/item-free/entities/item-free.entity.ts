import { Column, Entity, PrimaryColumn } from 'typeorm/index.js';

@Entity('item_free')
export class ItemFreeEntity {
  @PrimaryColumn({ type: 'varchar', length: 3 })
  ifwhs: string;

  @PrimaryColumn({ type: 'varchar', length: 20 })
  ifbarcode: string;

  @Column({ type: 'varchar', length: 100 })
  ifdesc: string;

  @Column({ type: 'varchar', length: 10 })
  ifbcreateby: string;

  @Column({ type: 'date' })
  ifupdate: Date;

  @Column({ type: 'date' })
  ifcreate: Date;
}
