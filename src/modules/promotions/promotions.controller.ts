import {
  BadRequestException,
  Controller,
  Get,
  Logger,
  Param,
  Query,
} from '@nestjs/common';
import { PromotionsService } from './promotions.service';

@Controller('promotions')
export class PromotionsController {
  private logger = new Logger(PromotionsController.name);

  constructor(private promotionService: PromotionsService) {}

  @Get('/product/:barcode/warehouse/:warehouse_code')
  async searchOnePromotion(
    @Param('barcode') barcode: string,
    @Param('warehouse_code') warehouse_code: string,
  ) {
    if (!barcode || !warehouse_code) {
      throw new BadRequestException('Invalid wrong');
    }

    const [promotion, discounts, sets, exchanges, promotionDate] =
      await Promise.all([
        this.promotionService.searchOnePromotionWithBarcode(barcode),
        this.promotionService.getAllDiscount(barcode, warehouse_code),
        this.promotionService.getAllSet(barcode, warehouse_code),
        this.promotionService.getAllExchangeByPromotion(
          barcode,
          warehouse_code,
        ),
        this.promotionService.getDatePromotionInWarehouse(warehouse_code),
      ]);

    return {
      ...promotion,
      promotion_date: promotionDate,
      discounts,
      sets: sets,
      exchanges: exchanges,
    };

    // throw new BadRequestException('Invalid wrong');
  }
}
