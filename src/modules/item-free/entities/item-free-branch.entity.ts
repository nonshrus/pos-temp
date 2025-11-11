import { Column, Entity, PrimaryColumn } from 'typeorm/index.js';

@Entity('item_free_branch')
export class ItemFreeBranchEntity {
  @PrimaryColumn({ type: 'varchar', length: 3 })
  ifbwhs: string;

  @Column({ type: 'varchar' })
  ifbstatus: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  ifbamount: number;

  @Column({ type: 'varchar', length: 10 })
  ifbcreateby: string;

  @Column({ type: 'date' })
  ifbupdate: Date;

  @Column({ type: 'date' })
  ifbcreate: Date;
}
