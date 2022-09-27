import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCustomerDto {
  @IsNotEmpty()
  @IsString()
  'cstcode': string;
  @IsNotEmpty()
  @IsString()
  'title_code': string;
  @IsNotEmpty()
  @IsString()
  'cstname': string;
  @IsNotEmpty()
  @IsString()
  'csttype': string;
  @IsNotEmpty()
  @IsString()
  'cstadd_no': string;
  @IsNotEmpty()
  @IsString()
  'cstadd_alley': string;
  @IsNotEmpty()
  @IsString()
  'cstadd_street': string;
  @IsNotEmpty()
  @IsString()
  'cstadd_moo': string;
  @IsNotEmpty()
  @IsString()
  'tmbn_code': string;
  @IsNotEmpty()
  @IsString()
  'ampr_code': string;
  @IsNotEmpty()
  @IsString()
  'prvn_code': string;
  @IsNotEmpty()
  @IsString()
  'cstline_type': string;
  @IsNotEmpty()
  @IsString()
  'cstline_code': string;
  @IsNotEmpty()
  @IsString()
  'csttel': string;
  @IsNotEmpty()
  @IsString()
  'cstfax': string;
  @IsNotEmpty()
  @IsString()
  'cstemail': string;
  @IsNotEmpty()
  @IsString()
  'csttaxid': string;
  @IsNotEmpty()
  @IsString()
  'cstbthd': string;
  @IsNotEmpty()
  @IsString()
  'cstnationid': string;
  @IsNotEmpty()
  @IsString()
  'csttitle_eng': string;
  @IsNotEmpty()
  @IsString()
  'cstname_eng': string;
  @IsNotEmpty()
  @IsString()
  'cgrcode': string;
  @IsNotEmpty()
  @IsString()
  'cgdcode': string;
  @IsNotEmpty()
  @IsString()
  'ctycode': string;
  @IsNotEmpty()
  @IsString()
  'crgcode': string;
  @IsNotEmpty()
  @IsString()
  'copcode': string;
  @IsNotEmpty()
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
