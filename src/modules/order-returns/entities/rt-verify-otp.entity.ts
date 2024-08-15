import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('return_verify_otp')
export class ReturnVerifyOtpEntity {
  @PrimaryColumn()
  rtno: string; // varchar(20) - เลขที่ใบรับคืน

  @PrimaryColumn()
  otp: string; // varchar(6) - OTP for verification

  @Column({ length: 3 })
  warehouse_code: string; // varchar(3) - Warehouse Code

  @Column({ length: 5 })
  cashier_no: string; // varchar(5) - Cashier Number

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  updated_at: Date; // timestamp - Creation time

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date; // timestamp - Creation time
}
