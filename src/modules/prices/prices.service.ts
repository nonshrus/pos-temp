import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DateHelper } from 'src/helpers/date.helper';
import { LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { ItemPriceChangeHistory } from './entities';

@Injectable()
export class PricesService {
  private logger = new Logger(PricesService.name);
  constructor(
    @InjectRepository(ItemPriceChangeHistory)
    private readonly itemPriceRepo: Repository<ItemPriceChangeHistory>,
  ) {}

  getPriceByToday() {
    const currentDate = DateHelper.getDateFormat();
    const nextDate = DateHelper.addDay(currentDate, 1);
    this.logger.log(`Get Price history today ${currentDate} - ${nextDate}`);

    return this.itemPriceRepo
      .createQueryBuilder('item_price')
      .where({ last_update: MoreThanOrEqual(currentDate) })
      .andWhere({ last_update: LessThanOrEqual(nextDate) })
      .getMany();
  }
}
