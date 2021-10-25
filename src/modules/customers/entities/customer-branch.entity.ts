import { AmphurEntity } from 'src/modules/locations/entities/amphur.entity';
import { ProvinceEntity } from 'src/modules/locations/entities/province.entity';
import { TambonEntity } from 'src/modules/locations/entities/tambon.entity';
import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { CustomerEntity } from './customer.entity';

@Entity('customer_branch')
export class CustomerBranchEntity {
  @PrimaryColumn()
  cstcode: string; // 		    varchar (15)	not null,		-- [PK] รหัสลูกค้า
  @PrimaryColumn()
  cstbcode: string; // 		    varchar (10)	not null,		-- [PK] เลขที่สาขา "00000", "00001"
  @Column({ default: '-' })
  cstbname?: string; // 		    varchar (30)	null default '-',		-- ชื่อสาขา

  @Column({ default: '-' })
  cstbadd_no?: string; // 		varchar (80)	null default '-',		-- ที่อยู่ (เลขที่)
  @Column({ default: '-' })
  cstbadd_alley?: string; // 	varchar (40)	null default '-',		-- ที่อยู่ (ซอย)
  @Column({ default: '-' })
  cstbadd_street?: string; // 	varchar (45)	null default '-',		-- ที่อยู่ (ถนน)
  @Column({ default: '-' })
  cstbadd_moo?: string; // 	    varchar (5)	null default '-',		-- ที่อยู่ (หมู่ที่)

  @Column()
  tmbn_code?: string; //		    varchar (15)	null,			-- [FK] รหัสตำบล
  @Column()
  ampr_code?: string; // 		varchar (15)	null,			-- [FK] รหัสอำเภอ
  @Column()
  prvn_code?: string; //		    varchar (15)	null,			-- [FK] รหัสจังหวัด
  @Column()
  cstbtel?: string; // 		    varchar (60)	null,			-- โทรศัพท์สาขาลูกค้า

  @Column()
  cstbupdate?: string; //		    date		null,			-- วันที่ Update แลกแต้มล่าสุด (พ.ศ.)
  @Column({ default: 'Y' })
  cstbactive?: string; //		char (1)	null default 'Y',		-- สถานะใช้งาน ('Y'=ใช้งานอยู่, 'N'=ไม่ใช้งาน)

  @ManyToOne((type) => CustomerEntity)
  @JoinColumn({ name: 'cstcode' })
  customer?: CustomerEntity;

  @ManyToOne((type) => TambonEntity)
  @JoinColumn({ name: 'tmbn_code' })
  tambon?: TambonEntity;

  @ManyToOne((type) => AmphurEntity)
  @JoinColumn({ name: 'ampr_code' })
  amphur?: AmphurEntity;

  @ManyToOne((type) => ProvinceEntity)
  @JoinColumn({ name: 'prvn_code' })
  province?: ProvinceEntity;
}
