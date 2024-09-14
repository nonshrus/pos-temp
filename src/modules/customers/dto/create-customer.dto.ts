import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCustomerDto {
  @IsNotEmpty()
  @IsString()
  'cstcode': string;
  // @IsNotEmpty()
  @IsString()
  'title_code': string;
  @IsNotEmpty()
  @IsString()
  'cstname': string;
  @IsNotEmpty()
  @IsString()
  'csttype': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'cstadd_no': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'cstadd_alley': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'cstadd_street': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'cstadd_moo': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'tmbn_code': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'ampr_code': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'prvn_code': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'cstline_type': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'cstline_code': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'csttel': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'cstfax': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'cstemail': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'csttaxid': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'cstbthd': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'cstnationid': string;
  @IsOptional()
  @IsString()
  'csttitle_eng': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'cstname_eng': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'cgrcode': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'cgdcode': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'ctycode': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'crgcode': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'copcode': string;
  // @IsNotEmpty()
  @IsOptional()
  @IsString()
  'owner_code': string;

  @IsString()
  @IsOptional()
  'ref_mem_code': string;

  // @IsNotEmpty()
  // @IsString()
  // 'cstactive': string;
}

// {
// "cstcode": "",
// "title_code": "",
// "cstname": "",
// "csttype": "",
// "cstadd_no": "",
// "cstadd_alley": "",
// "cstadd_street": "",
// "cstadd_moo": "",
// "tmbn_code": "",
// "ampr_code": "",
// "prvn_code": "",
// "cstline_type": "",
// "cstline_code": "",
// "csttel": "",
// "cstfax": "",
// "cstemail": "",
// "csttaxid": "",
// "cstbthd": "",
// "cstnationid": "",
// "csttitle_eng": "",
// "cstname_eng": "",
// "cstactive": "",
// "cgrcode": "",
// "cgdcode": "",
// "ctycode": "",
// "crgcode": "",
// "copcode": "",
// "owner_code": ""
// }
