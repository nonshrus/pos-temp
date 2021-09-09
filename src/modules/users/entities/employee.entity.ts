import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('zone_employee')
export class EmployeeEntity {
  @PrimaryColumn()
  ze_code: string; //  		varchar (10)	not null,		-- [PK]
  @Column()
  ze_name?: string; // 		varchar (50)	null,		
  @Column()
  ze_pass?: string; // 		varchar (10)	null,		
  @Column()
  ze_level?: string; // 	varchar (4)	null,		
  @Column()
  zw_code?: string; // 	char (1)		null,	
}
