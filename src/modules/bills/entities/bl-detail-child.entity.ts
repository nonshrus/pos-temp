import { Column, Entity, PrimaryColumn } from 'typeorm';

/**
 * bl_detail_child` (
  `bldc_pid` bigint(20) NOT NULL AUTO_INCREMENT,
  `bld_pid` bigint(20) DEFAULT NULL,

 */
@Entity('bl_detail_child')
export class BlDetailChildEntity {
  @PrimaryColumn({ name: 'bldc_pid' })
  bldc_pid: number;
  @Column({ name: 'bld_pid' })
  bld_pid: number;
}
