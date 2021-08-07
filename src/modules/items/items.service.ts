import { Injectable, Logger } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { Connection } from 'typeorm';
import { ItemEntity } from './entities/item.entity';
import { ItemDiscountRepository } from './repositories/item-discount.repository';
import { ItemExchangeRepository } from './repositories/item-exchange.repository';
import { ItemSetRepository } from './repositories/item-set.repository';
import { ItemRepository } from './repositories/item.repository';
import { UnitRepository } from './repositories/unit.repository';

@Injectable()
export class ItemsService {
  private logger = new Logger(ItemsService.name);

  constructor(
    private myposConnection: Connection,
    private itemRepository: ItemRepository,
    private itemDiscountRepository: ItemDiscountRepository,
    private itemSetRepository: ItemSetRepository,
    private itemExchangeRepository: ItemExchangeRepository,
    private unitRepository: UnitRepository,
  ) {}

  async getAllItems(option: BaseOptionParam): Promise<ItemEntity[]> {
    return this.itemRepository.find(option);
  }

  async getOneItem(barcode: string): Promise<ItemEntity> {
    const search = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where('(item.iprod = :iprod) AND item.iactive =:iactive', {
        iprod: barcode,
        iactive: 'Y',
      })
      .getOne();
    return search;
  }

  async searchItemByBarcode(
    barcode: string,
    option: BaseOptionParam = { take: 10 },
  ): Promise<any> {
    this.logger.log('search barcode ' + barcode);
    const search = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where('item.iprod like :iprod', { iprod: '%' + barcode + '%' })
      .take(option.take)
      .getMany();
    return search;
  }

  async searchItemByProductName(
    productName: string,
    option: BaseOptionParam = { take: 10 },
  ): Promise<any> {
    this.logger.log('search name ' + productName);
    const search = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where('item.idesc like :product_name', {
        product_name: '%' + productName + '%',
      })
      .take(option.take)
      .getMany();
    return search;
  }

  async searchItem(
    searchQuery: string,
    option: BaseOptionParam = { take: 10, skip: 0 },
  ): Promise<any> {
    this.logger.log('search search query ' + searchQuery);
    const search = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where(
        '(item.iprod LIKE :iprod) OR (item.idesc LIKE :idesc) AND item.iactive =:iactive',
        {
          iprod: '%' + searchQuery + '%',
          idesc: '%' + searchQuery + '%',
          iactive: 'Y',
        },
      )

      .take(option.take)
      .skip(option.skip)
      .getMany();
    return search;
  }

  async getAllDiscountByPromotion(
    barcode: string,
    warehouseCode?: string,
    seq?: string,
  ) {
    const queryCommand = this.itemDiscountRepository.createQueryBuilder('d');

    if (barcode) {
      queryCommand.andWhere('d.idprod = :barcode', { barcode });
    }

    if (warehouseCode) {
      queryCommand.andWhere('d.idwhs = :warehouseCode', { warehouseCode });
    }

    if (seq) {
      queryCommand.andWhere('d.idseq = :seq', { seq });
    }

    const discounts = await queryCommand.getMany();
    return discounts;
  }

  async getAllSetByPromotion(
    barcode: string,
    warehouseCode?: string,
    setid?: string,
  ) {
    const queryCommand = this.itemSetRepository.createQueryBuilder('s');
    if (barcode) {
      queryCommand.andWhere('s.setprod = :barcode', { barcode });
    }

    if (warehouseCode) {
      queryCommand.andWhere('s.setwhs = :warehouseCode', { warehouseCode });
    }

    if (setid) {
      queryCommand.andWhere('s.setid = :setid', { setid });
    }

    const sets = await queryCommand.getMany();
    return sets;
  }

  async getAllExchangeByPromotion(barcode: string, warehouseCode?: string) {
    const queryCommand = this.itemExchangeRepository.createQueryBuilder('ex');
    if (barcode) {
      queryCommand.andWhere('ex.ieiprod = :barcode', { barcode });
    }

    if (warehouseCode) {
      queryCommand.andWhere('ex.iewhs = :warehouseCode', { warehouseCode });
    }

    const exchanges = await queryCommand.getMany();
    return exchanges;
  }

  async getAllUnitByBarcode(barcode: string) {
    const queryCommand = this.unitRepository
      .createQueryBuilder('u')
      .leftJoin('u.unit_info', 'unit_info')
      .addSelect('unit_info.untdesc')
      .leftJoin('u.product', 'product')
      .addSelect('product.idesc')
      .andWhere('u.iprod = :barcode', { barcode });

    return await queryCommand.getMany();
  }
}
