import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DateHelper } from 'src/helpers/date.helper';
import { LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { ProductsService } from '../products/products.service';
import { ItemPriceChangeHistory } from './entities';

@Injectable()
export class PricesService {
  private logger = new Logger(PricesService.name);
  constructor(
    @InjectRepository(ItemPriceChangeHistory)
    private readonly itemPriceRepo: Repository<ItemPriceChangeHistory>,
    private readonly productsService: ProductsService,
  ) {}

  async getPriceByToday() {
    const currentDate = DateHelper.getDateFormat();
    const nextDate = DateHelper.addDay(currentDate, 1);
    this.logger.log(`Get Price history today ${currentDate} - ${nextDate}`);

    const items = await this.itemPriceRepo
      .createQueryBuilder('item_price')
      .where({ last_update: MoreThanOrEqual(currentDate) })
      .andWhere({ last_update: LessThanOrEqual(nextDate) })
      .getMany();

    const products = await Promise.all(
      items.map(async (item) => {
        const product = await this.productsService.getProductWithBarcode(item.barcode);

        return {
          ...item,
          unit_code: product.untcode,
        };
      }),
    );

    const productWithUnit = await Promise.all(
      products.map(async (product) => {
        const unit = await this.productsService.getProductUnit(product.unit_code);

        return { ...product, unit };
      }),
    );

    return productWithUnit;
  }
}
