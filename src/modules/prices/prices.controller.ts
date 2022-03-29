import { Controller, Get } from '@nestjs/common';
import { PricesService } from './prices.service';

@Controller('prices')
export class PricesController {
  constructor(private readonly pricesService: PricesService) {}

  @Get('history')
  async getItemPriceHistory() {
    const price = await this.pricesService.getPriceByToday();
    return { data: price };
  }
}
