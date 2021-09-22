import { Injectable, Logger } from '@nestjs/common';
import { getDateTimeTZAsiaBangkok, getDateTZAsiaBangkok } from 'src/utils/date';
import { ItemsService } from '../items/items.service';
import { PromotionDateRepository } from './repositories/promotion-date.repository';
import { PromotionRateRepository } from './repositories/promotion-rate.repository';

@Injectable()
export class PromotionsService {
  private logger = new Logger(PromotionsService.name);
  constructor(
    private promotionRateRepository: PromotionRateRepository,
    private promotionDateRepository: PromotionDateRepository,
    private itemsService: ItemsService,
  ) {}

  async searchOnePromotionWithBarcode(barcode: string) {
    return this.itemsService.getOneItem(barcode);
  }

  async getAllDiscount(barcode: string, warehouseCode: string) {
    return this.itemsService.getAllDiscountByPromotion(barcode, warehouseCode);
  }

  async getAllSet(warehouseCode: string, setId?: string, barcode?: string  ) {
    return this.itemsService.getAllSetByPromotion(warehouseCode, setId, barcode);
  }

  async getAllExchangeByPromotion(barcode: string, warehouseCode: string) {
    return this.itemsService.getAllExchangeByPromotion(barcode, warehouseCode);
  }

  async getDatePromotionInWarehouse(warehouseCode: string) {
    return await this.promotionDateRepository
    .createQueryBuilder('item')
    .where('item.pdwhs = :pdwhs', { pdwhs: warehouseCode })  
    .andWhere('TIMESTAMP(CONCAT(item.pdfdate," ",item.pdftime)) <= TIMESTAMP(:datenow)', {
      datenow: getDateTimeTZAsiaBangkok(),
    })
    .andWhere('TIMESTAMP(CONCAT(item.pdtdate," ",item.pdttime)) >= TIMESTAMP(:datenow)', {
      datenow: getDateTimeTZAsiaBangkok(),
    })
    .getOne();
  }
}
