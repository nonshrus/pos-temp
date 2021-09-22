import { Controller, Logger, Get, Query, Param } from '@nestjs/common';
import { MoneyService } from './money.service';

@Controller('money')
export class MoneyController {
  private logger = new Logger(MoneyController.name);

  constructor(private moneyService: MoneyService) {}

  // V1
  @Get('/text_baht/:number')
  async thaiBahtText(@Param('number') number: string) {
    this.logger.log('text for thai baht ' + number);
    const text = this.moneyService.textMoneyThaiBaht(number)
    return {
      money_text: text,
    };
  }
}
