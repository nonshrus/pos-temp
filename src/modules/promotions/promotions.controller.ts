import { BadRequestException, Controller, Get, Logger, Param, Query } from '@nestjs/common';
import { LessThan } from 'typeorm';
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

    const [promotion, discounts, discountsMember, sets, promotionDate, exchanges, exchangesRate] = await Promise.all(
      [
        this.promotionService.getItemByBarcode(barcode),
        this.promotionService.getAllDiscount(barcode, warehouse_code),
        this.promotionService.getAllDiscountOnlyMemberByPromotion(warehouse_code, barcode),
        this.promotionService.getAllSet(warehouse_code, '', barcode),
        this.promotionService.getDatePromotionInWarehouse(warehouse_code),
        this.promotionService.getAllExchangeByPromotion(warehouse_code, barcode),
        this.promotionService.getAllExchangeRateByPromotion(warehouse_code),
      ],
    );
    let setChilds;
    if (sets.length > 0 && promotion) {
      setChilds = sets.map(async (item) => {
        const childs = await this.promotionService.getAllSet(item.setwhs, item.setid);
        const detailChilds = childs.map(async (item) => {
          const detailChild = await this.promotionService.getItemByBarcode(item.setprod);
          return { ...item, detailChild: detailChild };
        });

        return await Promise.all(detailChilds);
      });
      setChilds = await Promise.all(setChilds);
      setChilds = setChilds.shift();
    }
    let member_price = {};
    if (discountsMember) {
      const price_only_member =
        parseFloat(promotion.ipunit3.toString()) -
        (parseFloat(promotion.ipunit3.toString()) * parseFloat(discountsMember.member_discount)) /
          100;
      member_price = {
        price_only_member: Math.round(price_only_member).toFixed(2),
        score_only_member: discountsMember.member_score.toString(),
        discount_percent: discountsMember.member_discount,
      };
    }

    return {
      ...promotion,
      promotion_date: promotionDate ?? {},
      discounts,
      member_price,
      set: setChilds,
      exchanges,
      exchanges_rate: exchangesRate,
    };
  }

  @Get('/exchange/:warehouse_code')
  async searchPromotionExchange(@Param('warehouse_code') warehouse_code: string) {
    if (!warehouse_code) {
      throw new BadRequestException('Invalid wrong');
    }

    const [exchanges, exchangesRate, promotionDate] = await Promise.all([
      this.promotionService.getAllExchangeByPromotion(warehouse_code),
      this.promotionService.getAllExchangeRateByPromotion(warehouse_code),
      this.promotionService.getDatePromotionInWarehouse(warehouse_code),
    ]);
    let exchangeChilds;

    if (exchanges) {
      exchangeChilds = exchanges.map(async (item) => {
        const detailChild = await this.promotionService.getItemByBarcode(item.ieiprod);
        return { ...item, detailChild };
      });
      exchangeChilds = await Promise.all(exchangeChilds);
    }
    return {
      promotion_date: promotionDate ?? {},
      exchanges_rate: exchangesRate,
      exchanges: exchangeChilds,
    };
  }
}
