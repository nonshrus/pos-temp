import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DateHelper } from 'src/helpers/date.helper';
import { LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { ProductsService } from '../products/products.service';
import { ItemPriceChangeHistory } from './entities';
import { ItemSynPrice116Month } from './entities/item-syn-price-1-16-month.entity';
import { PriceOverlineLog } from './entities/price-overline-log.entity';
import { PriceOverlineLogType } from './entities/price_overline_log_type.entity';
import { CreatePriceOverlineLogDto } from './dtos/create-price-overline-log.dto';
import { create } from 'domain';

@Injectable()
export class PricesService {
  private logger = new Logger(PricesService.name);
  constructor(
    @InjectRepository(ItemPriceChangeHistory)
    private readonly itemPriceRepo: Repository<ItemPriceChangeHistory>,
    @InjectRepository(ItemSynPrice116Month)
    private readonly itemPricePeriodRepo: Repository<ItemSynPrice116Month>,
    private readonly productsService: ProductsService,
    @InjectRepository(PriceOverlineLog)
    private readonly priceOverlineLogRepo: Repository<PriceOverlineLog>,
    @InjectRepository(PriceOverlineLogType)
    private readonly priceOverlineLogTypeRepo: Repository<PriceOverlineLogType>
  ) {}

  async getPriceByToday() {
    const currentDate = DateHelper.getDateFormat();
    const nextDate = DateHelper.addDay(currentDate, 1);
    this.logger.log(`Get Price history today ${currentDate} - ${nextDate}`);

    const items = await this.itemPriceRepo
      .createQueryBuilder('item_price')
      // .where({ last_update: MoreThanOrEqual(currentDate) })
      // .andWhere({ last_update: LessThanOrEqual(nextDate) })
      .limit(10)
      .getMany();

    const products = await Promise.all(
      items.map(async (item) => {
        const product = await this.productsService.getProductWithBarcode(item.barcode);

        return {
          ...item,
          unit_code: product.untcode,
        };
      })
    );

    const productWithUnit = await Promise.all(
      products.map(async (product) => {
        const unit = await this.productsService.getProductUnit(product.unit_code);

        return { ...product, unit };
      })
    );

    return productWithUnit;
  }

  async getPricePeriod() {
    const items = await this.itemPricePeriodRepo.createQueryBuilder('item_price').getMany();

    const products = await Promise.all(
      items.map(async (item) => {
        const product = await this.productsService.getProductWithBarcode(item.barcode);

        return {
          ...item,
          product_name: product.idesc,
          new_price: item.unit_price,
          unit_code: product.untcode,
        };
      })
    );

    const productWithUnit = await Promise.all(
      products.map(async (product) => {
        const unit = await this.productsService.getProductUnit(product.unit_code);

        return { ...product, unit };
      })
    );

    return productWithUnit;
  }
  async createPriceOverlineLog(createPriceOverlineLogDto: CreatePriceOverlineLogDto) {
    createPriceOverlineLogDto.create_at = DateHelper.getDateTimeFormat();
    createPriceOverlineLogDto.update_at = DateHelper.getDateTimeFormat();
    console.log('createPriceOverlineLogDto', createPriceOverlineLogDto);
    const priceOverlineLog = await this.priceOverlineLogRepo.insert(createPriceOverlineLogDto);
    if (priceOverlineLog.raw.affectedRows === 0) {
      return { status: 400, message: 'Create Price Overline Log Failed' };
    } else {
      return { status: 201, message: 'Create Price Overline Log Success' };
    }
  }
}
