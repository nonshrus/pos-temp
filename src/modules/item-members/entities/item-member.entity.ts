import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('item_mem')
export class ItemMember {
  @PrimaryColumn({ name: 'memwhs', type: 'varchar', length: 4 })
  member_warehouse: string; //varchar(4)
  @PrimaryColumn({ name: 'memprod', type: 'varchar', length: 20 })
  member_barcode: string; // varchar(20)
  @Column({ name: 'mempricepdisc', type: 'decimal', precision: 5, scale: 2 })
  member_discount: string; // decimal(5,2) DEFAULT '0.00'
  @Column({ name: 'memprodscore', type: 'int', default: 1 })
  member_score: number; // int(11) DEFAULT '1'
  // tblactive: // date DEFAULT NULL
}
