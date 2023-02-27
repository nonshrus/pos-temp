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

  @Column({ name: 'created_date' })
  created_date: Date

  @Column({ name: 'updated_date' })
  updated_date: Date

  @Column({ name: 'so_warehouse' })
  so_warehouse: string

  @BeforeInsert()
  public insertCreateDate() {
    this.created_date = new Date()
    this.updated_date = new Date()
  }

  @BeforeUpdate()
  public updateUpdateDate() {
    this.updated_date = new Date()
  }


}