// export class CashierHeaderDto {
//   'ccfhwhs': string;
//   'ccfhyyyy': string;
//   'ccfhmm': string;
//   'ccfhdd': string;
//   'ccfhcashno': string;
//   'ccfhdate': string;
//   'ccfhuid': string;
//   'ccfhuname': string;
//   'ccfhamtchng_resve': number;
//   'ccfhamtchng': number;
//   'ccfhamtpick': number;
//   'ccfhamtclose': number;
//   'ccfhamtcom': number;
//   'ccfhamtcom_noncash': number;
//   'ccfhrtnetamt_com': number;
//   'ccfhcloseby': string;
//   'ccfhclosedt': string;
//   'ccfhstatus': string;
//   'ccfh_link': string;
// }
import { IsNotEmpty, IsString } from 'class-validator';
import { CashierHeaderEntity } from '../entities/cashier-header.entity';

export class CashierHeaderDto extends CashierHeaderEntity {}

export class CashierRegisterDto {
  @IsNotEmpty()
  @IsString()
  'ccfhwhs': string;
  @IsNotEmpty()
  @IsString()
  'ccfhuid': string;
  // @IsNotEmpty()
  // @IsString()
  // 'ccfhuname': string;
  @IsNotEmpty()
  @IsString()
  'ccfhamtchng_resve': string;
  @IsNotEmpty()
  @IsString()
  'ccfhamtchng': string;
}
