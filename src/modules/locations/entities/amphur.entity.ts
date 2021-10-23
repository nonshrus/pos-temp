import { Column, Entity, JoinColumn, OneToMany, PrimaryColumn } from 'typeorm';
import { TambonEntity } from './tambon.entity';

@Entity('amphur')
export class AmphurEntity {
  @PrimaryColumn()
  ampr_code: string; // varchar(15) COLLATE utf8_unicode_ci NOT NULL,
  @Column()
  ampr_name: string; // varchar(30) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  prvn_code: string; // varchar(15) COLLATE utf8_unicode_ci DEFAULT NULL,
  @Column()
  amprupdate: string; // date DEFAULT NULL,
  @Column()
  ampractive: string; // char(1) COLLATE utf8_unicode_ci DEFAULT 'Y',
  @Column()
  tblactive: string; // date DEFAULT NULL,

  @OneToMany((type) => TambonEntity, (entity: TambonEntity) => entity.amphur)
  @JoinColumn({ name: 'ampr_code', referencedColumnName: 'ampr_code' })
  tambons?: TambonEntity[];
}
