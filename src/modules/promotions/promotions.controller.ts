import { BadRequestException, Controller, Get, Logger, Param } from '@nestjs/common';
import { NumberHelper } from 'src/helpers/number.helper';
import { PromotionsService } from './promotions.service';
import { PromotionsItemFreeService } from './services/promotions-item-free.service';

@Controller('promotions')
export class PromotionsController {
  private logger = new Logger(PromotionsController.name);

  constructor(
    private promotionService: PromotionsService,
    private readonly promotionsItemFreeService: PromotionsItemFreeService
  ) {}

  @Get('/product/:barcode/warehouse/:warehouse_code')
  async searchOnePromotion(
    @Param('barcode') barcode: string,
    @Param('warehouse_code') warehouse_code: string
  ) {
    if (!barcode || !warehouse_code) {
      throw new BadRequestException('Invalid wrong');
    }

    const [
      promotion,
      discounts,
      discountsMember,
      sets,
      promotionDate,
      exchanges,
      exchangesRate,
      itemFrees,
    ] = await Promise.all([
      this.promotionService.getItemByBarcode(barcode),
      this.promotionService.getAllDiscount(barcode, warehouse_code),
      this.promotionService.getAllDiscountOnlyMemberByPromotion(warehouse_code, barcode),
      this.promotionService.getAllSet(warehouse_code, '', barcode),
      this.promotionService.getConfigPromotion(warehouse_code),
      this.promotionService.getAllExchangeByPromotion(warehouse_code, barcode),
      this.promotionService.getAllExchangeRateByPromotion(warehouse_code),
      // this.promotionsItemFreeService.getItemsBySaleSku(barcode, warehouse_code),
      this.promotionsItemFreeService.getItemsBySaleSkuWithProduct(barcode, warehouse_code),
    ]);
    let setChilds;
    if (sets.length > 0 && promotion) {
      setChilds = sets.map(async (item) => {
        const childs = await this.promotionService.getAllSet(item.setwhs, item.setid);
        const detailChilds = childs.map(async (item) => {
          const detailChild = await this.promotionService.getItemByBarcode(item.setprod);
          // FIXME: remove return detailChild
          return { ...item, detailChild: detailChild, product: detailChild };
        });

        return await Promise.all(detailChilds);
      });
      setChilds = await Promise.all(setChilds);
      setChilds = setChilds.shift();
    }

    let member_price = null;
    if (discountsMember) {
      const productPrice = parseFloat(promotion.ipunit3);
      const discountPrice = Math.round(
        productPrice * (parseFloat(discountsMember.member_discount) / 100)
      );
      const priceOnlyMember = productPrice - discountPrice;
      const discountPercent = parseFloat(discountsMember.member_discount);

      member_price = {
        price_only_member: NumberHelper.numberFormat2digit(priceOnlyMember),
        point_only_member: discountsMember.member_score.toString(),
        discount_percent: NumberHelper.numberFormat2digit(discountPercent),
        discount_price: NumberHelper.numberFormat2digit(discountPrice),
      };
    }

    if (promotionDate) {
      const startDate = promotionDate.pdfdate;
      const startTime = promotionDate.pdftime;
      const endDate = promotionDate.pdtdate;
      const endTime = promotionDate.pdttime;
    }

    return {
      ...promotion,
      promotion_date: promotionDate || null,
      promotion_active: true,
      discounts,
      member_price,
      set: setChilds,
      exchanges,
      exchanges_rate: exchangesRate,
      item_frees: itemFrees,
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
      this.promotionService.getConfigPromotion(warehouse_code),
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
      promotion_date: promotionDate || null,
      exchanges_rate: exchangesRate,
      exchanges: exchangeChilds,
    };
  }
}
