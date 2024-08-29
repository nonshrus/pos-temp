import { Controller, Get } from '@nestjs/common';
import { PricesService } from './prices.service';
import { DateHelper } from 'src/helpers';

@Controller('prices')
export class PricesController {
  constructor(private readonly pricesService: PricesService) {}

  @Get('history')
  async getItemPriceHistory() {
    const price = await this.pricesService.getPriceByToday();
    return { data: price };
  }

  @Get('history-period')
  async getItemPriceHistoryPeriod() {
    const isDate15OrEndDay = DateHelper.isDate15OrEndDay();
    if (isDate15OrEndDay == 403) {
      return { statusCode: isDate15OrEndDay };
    }
    const price = await this.pricesService.getPricePeriod();
    return { statusCode: 200, data: price };
  }
}
