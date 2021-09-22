import { Injectable, Logger } from '@nestjs/common';
import thaiBahtText from 'thai-baht-text';

@Injectable()
export class MoneyService {
  private logger = new Logger(MoneyService.name);

  textMoneyThaiBaht(number: string): string {
    return thaiBahtText(number);
  }
}
