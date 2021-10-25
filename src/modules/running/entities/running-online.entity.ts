import { Column, Entity, PrimaryColumn } from 'typeorm';

/*----------------------------------------------------------------

  `dcwhs` varchar(4) COLLATE utf8_unicode_ci NOT NULL,
  `dccode` char(2) COLLATE utf8_unicode_ci NOT NULL,
  `dcposno` char(1) COLLATE utf8_unicode_ci NOT NULL,
  `dccurrun` varchar(12) COLLATE utf8_unicode_ci DEFAULT NULL,
  `dcresetdte` datetime DEFAULT NULL,
  `dcdesc` varchar(60) COLLATE utf8_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`dcwhs`,`dccode`,`dcposno`)
----------------------------------------------------------------*/

@Entity('running_online')
export class RunningOnlineEntity {
  @PrimaryColumn()
  dcwhs: string;
  @PrimaryColumn()
  dccode: string;
  @PrimaryColumn()
  dcposno: string;
  @Column()
  dccurrun: string;
  @Column()
  dcresetdte: string;
  @Column()
  dcdesc: string;
}
