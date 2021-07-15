export class RtDetailChildEntity {
  rtdc_pid: number; //		bigint		not  null   auto_increment,	-- New Increment [PK]
  rtd_pid: number; //		bigint		null,				-- Link rt_detail [FK]
}
