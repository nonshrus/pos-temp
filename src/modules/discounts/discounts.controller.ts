import { Controller, Get } from '@nestjs/common';
import { DiscountsService } from './discounts.service';

@Controller('discounts')
export class DiscountsController {
  constructor(private readonly discountsService: DiscountsService) {}
  @Get('events')
  async discountsEvent() {
    const events = await this.discountsService.getDiscountEvent();
    return {
      data: events,
    };
  }
}
