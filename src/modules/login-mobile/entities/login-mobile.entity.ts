import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('ln_mb')
export class LoginMobileEntity {
  @PrimaryColumn({ length: 1 })
  pos_id: string;

  @PrimaryColumn({ length: 1 })
  pos_no: string;

  @PrimaryColumn({ type: 'timestamp' })
  last_login: Date;

  @PrimaryColumn({ length: 6 })
  uname: string;

  @Column({ length: 3 })
  uwhs: string;
}
