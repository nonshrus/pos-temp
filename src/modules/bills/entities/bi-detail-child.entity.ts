export class BiDetailChildEntity {
  bidc_pid: number; //		bigint		not  null   auto_increment,	-- New Increment [PK]
  bid_pid: number; //		bigint		null,				-- Link bi_detail [FK]
}
