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
import { CashierHeaderEntity } from '../entities/cashier-header.entity';

export class CashierHeaderDto extends CashierHeaderEntity {}
