import {
  BadRequestException,
  Controller,
  Get,
  Logger,
  Param,
  Query,
} from '@nestjs/common';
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

    const [promotion, discounts, sets, promotionDate,exchanges] =
      await Promise.all([
        this.promotionService.searchOnePromotionWithBarcode(barcode),
        this.promotionService.getAllDiscount(barcode, warehouse_code),
        this.promotionService.getAllSet(warehouse_code, '', barcode ),       
        this.promotionService.getDatePromotionInWarehouse(warehouse_code),
        this.promotionService.getAllExchangeByPromotion(
          warehouse_code, barcode
        ),
      ]);
      let setChilds;

      if(sets){
        setChilds = sets.map(
          async (item) => {
           const childs = await this.promotionService.getAllSet(
              item.setwhs,item.setid
          );
          const detailChilds = childs.map(async (item) => {
            const detailChild = await this.promotionService.searchOnePromotionWithBarcode(item.setprod);
            return {...item,detailChild};
          })

          return await Promise.all(detailChilds);
         
          },
        );
        setChilds = await Promise.all(setChilds)
      }
     

    return {
      ...promotion,
      promotion_date: promotionDate??{},
      discounts,
      set: setChilds.shift(),
      exchanges
    };
  }

  @Get('/exchange/:warehouse_code')
  async searchPromotionExchange(
    @Param('warehouse_code') warehouse_code: string,
  ) {
    if (!warehouse_code) {
      throw new BadRequestException('Invalid wrong');
    }

    const [exchanges, exchangesRate, promotionDate] =
      await Promise.all([      
        this.promotionService.getAllExchangeByPromotion(
          warehouse_code,
        ),
        this.promotionService.getAllExchangeRateByPromotion(
          warehouse_code,
        ),
        this.promotionService.getDatePromotionInWarehouse(warehouse_code),
      ]);    
      let exchangeChilds;

      if(exchanges){
        exchangeChilds = exchanges.map(
          async (item) => {
           const childs = await this.promotionService.getAllExchangeByPromotion(
              item.iewhs,item.ieiprod
          );
          const detailChilds = childs.map(async (item) => {
            const detailChild = await this.promotionService.searchOnePromotionWithBarcode(item.ieiprod);
            return {...item,detailChild};
          })

          return await Promise.all(detailChilds);
         
          },
        );
        exchangeChilds = await Promise.all(exchangeChilds)
      }
    return {
      promotion_date: promotionDate??{},
      exchanges_rate: exchangesRate,
      exchanges: exchangeChilds,
    };
  }

  
}
