import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('wholesale')
export class Wholesale {
  @PrimaryColumn({
    name: 'barcode',
    type: 'varchar',
    length: 20,
    charset: 'utf8',
    collation: 'utf8_unicode_ci',
  })
  barcode: string;

  @PrimaryColumn({
    name: 'warehouse_code',
    type: 'varchar',
    length: 4,
    charset: 'utf8',
    collation: 'utf8_unicode_ci',
  })
  warehouse_code: string;

  @PrimaryColumn({
    name: 'level',
    type: 'varchar',
    length: 1,
    charset: 'utf8',
    collation: 'utf8_unicode_ci',
  })
  level: string;

  @Column({
    name: 'unit_code',
    type: 'varchar',
    length: 10,
    charset: 'utf8',
    collation: 'utf8_unicode_ci',
    nullable: false,
  })
  unit_code: string;

  @Column({
    name: 'unit_conv',
    type: 'decimal',
    precision: 8,
    scale: 2,
    default: 0.0,
  })
  unit_conv: number;

  @Column({ name: 'qty', type: 'int', nullable: false })
  qty: number;

  @Column({
    name: 'price',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0.0,
  })
  price: number;

  @Column({
    name: 'created_by',
    type: 'varchar',
    length: 10,
    charset: 'utf8',
    collation: 'utf8_unicode_ci',
    nullable: false,
  })
  created_by: string;

  @Column({
    name: 'created_date',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  created_date?: Date;

  @Column({
    name: 'wholesale_state',
    type: 'char',
    length: 1,
    charset: 'utf8',
    collation: 'utf8_unicode_ci',
    default: 'Y',
  })
  wholesale_state: string;
}
