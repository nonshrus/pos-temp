import { BeforeInsert, BeforeUpdate, Column, Entity, PrimaryColumn } from "typeorm";

@Entity('bill_payment')
export class BillPaymentEntity {
  @PrimaryColumn({ name: 'order_no' })
  order_no: string

  @Column({ name: 'ref1' })
  ref1: string

  @Column({ name: 'ref2' })
  ref2: string

  @Column({ name: 'ref3' })
  ref3: string

  @Column({ name: 'payment_date', type: 'datetime' })
  payment_date: string

  @Column({ name: 'amount' })
  amount: number

  @Column({ name: 'created_at' })
  created_at: Date

  @Column({ name: 'updated_at' })
  updated_at: Date

  @Column({ name: 'so_warehouse' })
  so_warehouse: string


}