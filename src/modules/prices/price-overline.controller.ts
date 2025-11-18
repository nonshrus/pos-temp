import { Body, Controller, Post } from '@nestjs/common';
import { PricesService } from './prices.service';
import { CreatePriceOverlineLogDto } from './dtos/create-price-overline-log.dto';

@Controller('prices/overline')
export class PriceOverlineController {
  constructor(private readonly pricesService: PricesService) {}
  @Post('create')
  async createOverlinePriceRecord(@Body() createPriceOverlineLogDto: CreatePriceOverlineLogDto) {
    const result = await this.pricesService.createPriceOverlineLog(createPriceOverlineLogDto);
    return result;
  }
}
