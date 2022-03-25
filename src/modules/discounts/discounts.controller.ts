import { Controller, Get, Logger, Param } from '@nestjs/common';
import { DiscountsService } from './discounts.service';

@Controller('discounts')
export class DiscountsController {
  private logger = new Logger(DiscountsController.name);
  constructor(private readonly discountsService: DiscountsService) {}

  @Get('/:event_type/:coupon_no')
  async getDiscountsEventType(
    @Param('event_type') eventType: string,
    @Param('coupon_no') couponNo: string,
  ) {
    this.logger.log('event => ' + eventType + ' coupon => ' + couponNo);
    if (eventType?.trim() === 'coupon') {
      if (couponNo) {
        const coupon = await this.discountsService.getCustomerCouponByNo(couponNo);

        return {
          data: coupon,
        };
      }
    }
  }

  @Get('events')
  async discountsEvent() {
    const events = await this.discountsService.getDiscountEvent();
    return {
      data: events,
    };
  }
}
