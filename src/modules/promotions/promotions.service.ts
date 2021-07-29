import { Injectable, Logger } from '@nestjs/common';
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

  async getAllSet(barcode: string, warehouseCode: string) {
    return this.itemsService.getAllSetByPromotion(barcode, warehouseCode);
  }

  async getAllExchangeByPromotion(barcode: string, warehouseCode: string) {
    return this.itemsService.getAllExchangeByPromotion(barcode, warehouseCode);
  }

  async getDatePromotionInWarehouse(warehouseCode: string) {
    return this.promotionDateRepository.findOne({ pdwhs: warehouseCode });
  }
}
