import { BadRequestException, Controller, Get, Logger, Param } from '@nestjs/common';
import dayjs from 'dayjs';
import { NumberHelper } from 'src/helpers/number.helper';
import { PromotionDateEntity } from './entities/promotion-date.entity';
import { PromotionsService } from './promotions.service';
import { PromotionsItemFreeService } from './services/promotions-item-free.service';

@Controller('promotions')
export class PromotionsController {
  private logger = new Logger(PromotionsController.name);

  constructor(
    private promotionService: PromotionsService,
    private readonly promotionsItemFreeService: PromotionsItemFreeService
  ) {}

  @Get('test')
  async test() {
    return await this.promotionService.getItemsBuffet('0900300014', '999');
  }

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
      unitMulti,
      itemFrees,
      buffet,
    ] = await Promise.all([
      this.promotionService.getItemByBarcode(barcode),
      this.promotionService.getAllDiscount(barcode, warehouse_code),
      this.promotionService.getAllDiscountOnlyMemberByPromotion(warehouse_code, barcode),
      this.promotionService.getAllSet(warehouse_code, '', barcode),
      this.promotionService.getConfigPromotion(warehouse_code),
      this.promotionService.getAllExchangeByPromotion(warehouse_code, barcode),
      this.promotionService.getAllExchangeRateByPromotion(warehouse_code),
      // this.promotionsItemFreeService.getItemsBySaleSku(barcode, warehouse_code),
      this.promotionService.getAllUnitByBarcode(barcode),
      this.promotionsItemFreeService.getItemsBySaleSkuWithProduct(barcode, warehouse_code),
      this.promotionService.getItemsBuffet(barcode, warehouse_code),
    ]);
    const unitMultiList = unitMulti.map((e) => {
      return {
        no: e.unitseq,
        main_name: e.unit_info.untdesc,
        name: e.unit_info_main.untdesc,
        unit: e.unitconv,
        price: e.unitp3,
      };
    });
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

    let promotionActive = false;
    let currentPromotionDate = null;
    if (promotionDate) {
      currentPromotionDate = this.preparePromotionDate(promotionDate);
      if (
        this.canPromotion(
          currentPromotionDate.pdfdate,
          currentPromotionDate.pdtdate,
          currentPromotionDate.pdftime,
          currentPromotionDate.pdttime
        )
      ) {
        promotionActive = true;
      }
    }

    const result = this.resultPromotion(
      {
        discounts,
        member_price,
        set: setChilds,
        exchanges,
        exchanges_rate: exchangesRate,
        item_frees: itemFrees,
      },
      promotionActive
    );

    return {
      ...promotion,
      promotion_date: currentPromotionDate,
      promotion_active: promotionActive,
      unit_multi: unitMultiList,
      ...result,
      set_buffet: buffet,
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

    let promotionActive = false;
    let currentPromotionDate = null;
    if (promotionDate) {
      currentPromotionDate = this.preparePromotionDate(promotionDate);
      if (
        this.canPromotion(
          currentPromotionDate.pdfdate,
          currentPromotionDate.pdtdate,
          currentPromotionDate.pdftime,
          currentPromotionDate.pdttime
        )
      ) {
        promotionActive = true;
      }
    }

    const result = this.resultPromotionExchange(
      {
        exchanges_rate: exchangesRate,
        exchanges: exchangeChilds,
      },
      promotionActive
    );

    return {
      promotion_date: currentPromotionDate,
      promotion_active: promotionActive,
      ...result,
    };
  }
  @Get('/:warehouse_code/items')
  async getpromotionItems(@Param('warehouse_code') warehouseCode: string) {
    const result = await this.promotionService.getPromotionItems(warehouseCode);
    return result;
  }

  @Get('/:warehouse_code/items/top')
  async getItemTopByBranch(@Param('warehouse_code') warehouseCode: string) {
    const result = await this.promotionService.getItemTopByBranch(warehouseCode);
    return result;
  }

  private preparePromotionDate(promotionDate: PromotionDateEntity) {
    const _promotionDate = promotionDate;
    const startDate = _promotionDate.pdfdate;
    const startTime = _promotionDate.pdftime;
    const endDate = _promotionDate.pdtdate;
    const endTime = _promotionDate.pdttime;

    const promotionBegin = dayjs(`${startDate} ${startTime}`).toISOString();
    const promotionEnd = dayjs(`${endDate} ${endTime}`).toISOString();
    // _promotionDate['begin'] = promotionBegin;
    // _promotionDate['end'] = promotionEnd;

    return _promotionDate;
  }

  private canPromotion(
    startDate: string,
    endDate: string,
    startTime: string,
    endTime: string
  ): boolean {
    // const canDate = dayjs().isAfter(dayjs(startDate)) && dayjs().isBefore(endDate);
    const [startTimeHour, startTimeMinute, startTimeSecond] = startTime.split(':');
    const [endTimeHour, endTimeMinute, endTimeSecond] = endTime.split(':');
    const dateTimeStart = dayjs(startDate)
      .hour(+startTimeHour)
      .minute(+startTimeMinute)
      .second(+startTimeSecond);
    const dateTimeEnd = dayjs(endDate)
      .hour(+endTimeHour)
      .minute(+endTimeMinute)
      .second(+endTimeSecond);
    const canTime = dayjs().isAfter(dateTimeStart) && dayjs().isBefore(dateTimeEnd);
    // console.log(dateTimeStart);
    // console.log(dayjs().isBefore(endDate));
    // console.log(dayjs().isBefore(dayjs(startDate)));
    return canTime;
  }

  private resultPromotion(
    { discounts, member_price, set, exchanges, exchanges_rate, item_frees },
    active: boolean
  ) {
    if (!active) {
      return {
        discounts: [],
        member_price: null,
        set: [],
        exchanges: [],
        exchanges_rate: [],
        item_frees: [],
      };
    }

    return {
      discounts,
      member_price,
      set: set ?? [],
      exchanges,
      exchanges_rate: exchanges_rate,
      item_frees: item_frees,
    };
  }

  private resultPromotionExchange({ exchanges_rate, exchanges }, active: boolean) {
    if (!active) {
      return {
        exchanges_rate: [],
        exchanges: [],
      };
    }

    return {
      exchanges_rate: exchanges_rate,
      exchanges: exchanges,
    };
  }
}
