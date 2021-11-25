import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_type')
export class ItemTypeEntity {
  @PrimaryColumn({ type: 'varchar', length: 10 })
  itycode: string;
  @Column({ type: 'varchar', length: 50 })
  itydesc: string;
  @Column({ type: 'date' })
  ityupdate: string;
  @Column({ type: 'char', length: 1 })
  ityactive: string;
}
