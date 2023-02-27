import { BeforeInsert, BeforeUpdate, Column, Entity, PrimaryColumn } from "typeorm";

export enum MethodState {
  CASH = 'cash',
  TRANSFER = 'transfer',
  CREDIT = 'credit'
}

@Entity('bill_delivery')
export class BillDeliveryEntity {
  @PrimaryColumn({ name: 'order_no' })
  order_no: string

  @Column({ name: 'net_amount' })
  net_amount: number

  @Column({ name: 'payment_method', type: 'enum', enum: MethodState })
  payment_method: MethodState

  @Column({ name: 'payment_date', type: 'datetime' })
  payment_date: string

  @Column({ name: 'close_date', type: 'datetime' })
  close_date: string

  @Column({ name: 'pay_amount' })
  pay_amount: number

  @Column({ name: 'created_date' })
  created_date: Date

  @Column({ name: 'updated_date' })
  updated_date: Date

  @Column({ name: 'status' })
  status: string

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