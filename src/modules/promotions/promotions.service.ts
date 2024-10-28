import { Injectable, Logger } from '@nestjs/common';
import { getDateTimeTZAsiaBangkok, getDateTZAsiaBangkok } from 'src/utils/date';
import { ItemsService } from '../items/items.service';
import { ProductsService } from '../products/products.service';
import { PromotionDateRepository } from './repositories/promotion-date.repository';
import { PromotionRateRepository } from './repositories/promotion-rate.repository';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PromotionsService {
  private logger = new Logger(PromotionsService.name);
  private saleUrl: string;
  constructor(
    private promotionRateRepository: PromotionRateRepository,
    private promotionDateRepository: PromotionDateRepository,
    private itemsService: ItemsService,
    private productsService: ProductsService,
    private httpService: HttpService,
    private configService: ConfigService
  ) {
    this.saleUrl = configService.get('SALE_SERVICE_URL');
  }

  async searchOnePromotionWithBarcode(barcode: string) {
    return this.itemsService.getOneItem(barcode);
  }

  async getItemByBarcode(barcode: string) {
    const currentItem = await this.itemsService.getItemByBarcode(barcode);
    if (currentItem) {
      const { item, barcode, parcode } = currentItem;
      return { barcode, parcode, ...item };
    }
    return null;
  }

  async getAllDiscount(barcode: string, warehouseCode: string) {
    return this.itemsService.getAllDiscountByPromotion(barcode, warehouseCode);
  }

  async getAllSet(warehouseCode: string, setId?: string, barcode?: string) {
    return this.itemsService.getAllSetByPromotion(warehouseCode, setId, barcode);
  }

  async getAllExchangeByPromotion(warehouseCode: string, barcode?: string) {
    return this.itemsService.getAllExchangeByPromotion(warehouseCode, barcode);
  }

  async getAllDiscountOnlyMemberByPromotion(warehouseCode: string, barcode?: string) {
    return this.productsService.getPriceDiscountOnlyMember(warehouseCode, barcode);
  }

  async getParcodeByBarcode(
    barcode: string
    // option: BaseOptionParam = { take: 10 },
  ): Promise<any> {
    // this.logger.log('get parcode item by barcode ' + barcode);
    const item = await this.productsService.getParcodeByBarcode(barcode);
    let useBarcode = barcode;
    if (item) {
      useBarcode = item.parcode;
    }
    return useBarcode;
  }

  async getAllUnitByBarcode(barcode?: string) {
    const parcode = await this.getParcodeByBarcode(barcode);
    return this.productsService.getAllUnitByBarcode(parcode);
  }

  async getAllExchangeRateByPromotion(warehouseCode: string) {
    return this.promotionRateRepository
      .createQueryBuilder('item')
      .where('item.prwhs = :prwhs', { prwhs: warehouseCode })
      .getMany();
  }

  async getDatePromotionInWarehouse(warehouseCode: string) {
    return this.promotionDateRepository
      .createQueryBuilder('item')
      .where('item.pdwhs = :pdwhs', { pdwhs: warehouseCode })
      .andWhere('DATE(item.pdfdate) <= DATE(:datenow)', {
        datenow: getDateTimeTZAsiaBangkok(),
      })
      .andWhere('DATE(item.pdtdate) >= DATE(:datenow)', {
        datenow: getDateTimeTZAsiaBangkok(),
      })
      .andWhere('TIME(item.pdftime) <= TIME(:datenow)', {
        datenow: getDateTimeTZAsiaBangkok(),
      })
      .andWhere('TIME(item.pdttime) >= TIME(:datenow)', {
        datenow: getDateTimeTZAsiaBangkok(),
      })
      .getOne();
  }

  async getConfigPromotion(warehouseCode: string) {
    return this.promotionDateRepository
      .createQueryBuilder('item')
      .where('item.pdwhs = :pdwhs', { pdwhs: warehouseCode })
      .getOne();
  }
  async getPromotionItems(warehouseCode: string) {
    const promotionItems = await this.httpService.axiosRef.get(
      `${this.saleUrl}/v1/sales/items/promotion`,
      { params: { warehouse_code: warehouseCode } }
    );
    return { data: promotionItems.data };
  }
  async getItemTopByBranch(warehouseCode: string) {
    const promotionItems = await this.httpService.axiosRef.get(
      `${this.saleUrl}/v1/sales/items/top/${warehouseCode}`
    );
    return { data: promotionItems.data };
  }
}
