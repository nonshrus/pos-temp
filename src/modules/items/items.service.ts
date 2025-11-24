import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { Connection } from 'typeorm';
import { ItemEntity } from './entities/item.entity';
import { ItemBarcodeRepository } from './repositories/item-barcode.repository';
import { ItemDiscountRepository } from './repositories/item-discount.repository';
import { ItemLineDiscountEntity } from './entities/item-line-discount.entity';
import { ItemLineDiscountRepository } from './repositories/item-line-discount.repository';
import { ItemExchangeRepository } from './repositories/item-exchange.repository';
import { ItemSetRepository } from './repositories/item-set.repository';
import { ItemRepository } from './repositories/item.repository';
import { UnitRepository } from './repositories/unit.repository';
import { Cnsup } from './dto/cnsup';

@Injectable()
export class ItemsService {
  private logger = new Logger(ItemsService.name);

  constructor(
    private myposConnection: Connection,
    private itemRepository: ItemRepository,
    private itemDiscountRepository: ItemDiscountRepository,
    private itemSetRepository: ItemSetRepository,
    private itemExchangeRepository: ItemExchangeRepository,
    private itemBarcodeRepository: ItemBarcodeRepository,
    private unitRepository: UnitRepository,
    private itemLineDiscountRepository: ItemLineDiscountRepository
  ) {}

  async getAllItems(option: BaseOptionParam): Promise<ItemEntity[]> {
    return this.itemRepository.find(option);
  }

  async getAllItemsInformation(option: BaseOptionParam): Promise<ItemEntity[]> {
    const data = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoin('item.group', 'group')
      .addSelect('group.igrcode')
      .addSelect('group.igrdesc')
      .addSelect('group.itycode')
      .take(option.take)
      .skip(option.skip)
      .orderBy(option.order)
      .getMany();
    return data;
  }

  async getAllItemsByGroup(groupCode: string, option: BaseOptionParam): Promise<ItemEntity[]> {
    const data = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoin('item.group', 'group')
      .addSelect('group.igrcode')
      .addSelect('group.igrdesc')
      .addSelect('group.itycode')
      .where({ igrcode: groupCode })
      .take(option.take)
      .skip(option.skip)
      .orderBy(option.order)
      .getMany();
    return data;
  }

  async getAllItemsByType(typeCode: string, option: BaseOptionParam): Promise<ItemEntity[]> {
    const data = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoin('item.group', 'group')
      .addSelect('group.igrcode')
      .addSelect('group.igrdesc')
      .addSelect('group.itycode')
      .where('group.itycode = :typeCode', { typeCode })
      .andWhere('item.iactive = :active', { active: 'Y' })
      .take(option.take)
      .skip(option.skip)
      .orderBy(option.order)
      .getMany();
    return data;
  }

  async getAllItemsByBrand(brandCode: string, option: BaseOptionParam): Promise<ItemEntity[]> {
    const data = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoin('item.group', 'group')
      .addSelect('group.igrcode')
      .addSelect('group.igrdesc')
      .addSelect('group.itycode')
      .where('item.brncode = :brandCode', { brandCode })
      .andWhere('item.iactive = :active', { active: 'Y' })
      .take(option.take)
      .skip(option.skip)
      .orderBy(option.order)
      .getMany();
    return data;
  }

  async countAllItemsByGroup(groupCode: string, option: BaseOptionParam): Promise<number> {
    const count = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where({ igrcode: groupCode })
      .andWhere('item.iactive = :active', { active: 'Y' })
      .take(option.take)
      .skip(option.skip)
      .orderBy(option.order)
      .getCount();
    return count;
  }

  async countAllItemsByType(typeCode: string, option: BaseOptionParam): Promise<number> {
    const count = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where('group.itycode = :typeCode', { typeCode })
      .andWhere('item.iactive = :active', { active: 'Y' })
      .take(option.take)
      .skip(option.skip)
      .orderBy(option.order)
      .getCount();
    return count;
  }

  async countAllItemsByBrand(brandCode: string, option: BaseOptionParam): Promise<number> {
    const count = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoin('item.group', 'group')
      .addSelect('group.igrcode')
      .addSelect('group.igrdesc')
      .addSelect('group.itycode')
      .where('item.brncode = :brandCode', { brandCode })
      .andWhere('item.iactive = :active', { active: 'Y' })
      .take(option.take)
      .skip(option.skip)
      .orderBy(option.order)
      .getCount();
    return count;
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

  async getItemByBarcode(barcode: string): Promise<any> {
    // this.logger.log('search barcode ' + barcode);
    const search = await this.itemBarcodeRepository
      .createQueryBuilder('item_barcode')
      .select('item_barcode.barcode')
      .addSelect('item_barcode.parcode')
      .addSelect('item', 'item')
      .leftJoin('item_barcode.item', 'item', 'item_barcode.parcode = item.iprod')
      .leftJoin('item_cnsup', 'item_cnsup', 'item.cncode = item_cnsup.cncode')
      .leftJoinAndSelect('item.cnsup', 'cnsup')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where('item_barcode.barcode = :barcode', {
        barcode: barcode,
      })
      .andWhere('item_barcode.baractive = :active', { active: 'Y' })
      .andWhere('item.iactive = :active', { active: 'Y' })
      .addOrderBy('item.idesc', 'ASC')
      .getOne();
    return search;
  }

  async searchItemByBarcode(barcode: string, option: BaseOptionParam = { take: 10 }): Promise<any> {
    // this.logger.log('search barcode ' + barcode);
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

  async getParcodeByBarcode(
    barcode: string
    // option: BaseOptionParam = { take: 10 },
  ): Promise<any> {
    // this.logger.log('get parcode item by barcode ' + barcode);
    const search = await this.itemBarcodeRepository
      .createQueryBuilder('item_barcode')
      .select('item_barcode.parcode')
      .where('item_barcode.barcode = :barcode', {
        barcode: barcode,
      })
      .andWhere('item_barcode.baractive = :active', { active: 'Y' })
      .getOne();
    return search;
  }

  async getParcodeItemByBarcode(
    barcode: string
    // option: BaseOptionParam = { take: 10 },
  ): Promise<any> {
    // this.logger.log('get parcode item by barcode ' + barcode);
    const search = await this.itemBarcodeRepository
      .createQueryBuilder('item_barcode')
      .select('item_barcode.parcode')
      .addSelect('item_barcode.barcode')
      .addSelect('item.iprod')
      .addSelect('item.idesc')
      .leftJoin('item_barcode.item', 'item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where('item_barcode.barcode = :barcode', {
        barcode: barcode,
      })
      .andWhere('item_barcode.baractive = :active', { active: 'Y' })
      .groupBy('item_barcode.parcode')
      // .addOrderBy('item.idesc', 'ASC')
      // .take(option.take)
      .getOne();
    return search;
  }

  async searchItemByProductName(
    productName: string,
    option: BaseOptionParam = { take: 10 }
  ): Promise<any> {
    this.logger.log('search name ' + productName);
    const search = await this.itemRepository
      .createQueryBuilder('item')
      // .leftJoinAndSelect('item.unit', 'unit')
      // .leftJoinAndSelect('item.brand', 'brand')
      // .leftJoinAndSelect('item.group', 'group')
      .leftJoin('item.multi_barcode', 'multi_barcode')
      .addSelect('multi_barcode.barcode')
      .addSelect('multi_barcode.parcode')
      .where('item.idesc like :product_name', {
        product_name: '%' + productName + '%',
      })
      .take(option.take)
      .addOrderBy('item.idesc', 'ASC')
      .getMany();
    return search;
  }

  async searchMultiItemByBarcodeOrName(
    barcode: string,
    productName: string,
    option: BaseOptionParam = { offset: 0, limit: 10 }
  ): Promise<any> {
    // this.logger.log('search name ' + barcode);
    const search = await this.itemBarcodeRepository
      .createQueryBuilder('item_barcode')
      .select('item_barcode.parcode')
      .addSelect('item_barcode.barcode')
      .addSelect('item.iprod')
      .addSelect('item.idesc')
      .addSelect('item.iscst')
      .addSelect('item.ipunit1')
      .addSelect('item.ipunit3')
      .leftJoin('item_barcode.item', 'item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where('item_barcode.barcode like :barcode OR item.idesc like :product_name ', {
        barcode: '%' + barcode + '%',
        product_name: '%' + productName + '%',
      })
      .andWhere('item_barcode.baractive = :active', { active: 'Y' })
      .addOrderBy('item.idesc', 'ASC')
      .limit(option.limit)
      .offset(option.offset)
      .getMany();
    return search;
  }

  async searchMultiItemByBarcode(
    barcode: string,
    option: BaseOptionParam = { limit: 10, offset: 0 }
  ): Promise<any> {
    this.logger.log('search name ' + barcode);
    const search = await this.itemBarcodeRepository
      .createQueryBuilder('item_barcode')
      .select('item_barcode.parcode')
      .addSelect('item_barcode.barcode')
      .addSelect('item.iprod')
      .addSelect('item.idesc')
      .addSelect('item.iscst')
      .addSelect('item.ipunit1')
      .addSelect('item.ipunit3')
      .leftJoin('item_barcode.item', 'item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where('item_barcode.barcode like :barcode', {
        barcode: '%' + barcode + '%',
      })
      .andWhere('item_barcode.baractive = :active', { active: 'Y' })
      .addOrderBy('item.idesc', 'ASC')
      .limit(option.limit)
      .offset(option.offset)
      .getMany();
    return search;
  }

  async searchMultiItemByProductName(
    productName: string,
    option: BaseOptionParam = { limit: 10, offset: 0 }
  ): Promise<any> {
    this.logger.log('search name ' + productName);
    const search = await this.itemBarcodeRepository
      .createQueryBuilder('item_barcode')
      .select('item_barcode.parcode')
      .addSelect('item_barcode.barcode')
      .addSelect('item.iprod')
      .addSelect('item.idesc')
      .addSelect('item.iscst')
      .addSelect('item.ipunit1')
      .addSelect('item.ipunit3')
      .leftJoin('item_barcode.item', 'item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where('item.idesc like :product_name', {
        product_name: '%' + productName + '%',
      })
      .andWhere('item_barcode.baractive = :active', { active: 'Y' })
      .groupBy('item_barcode.parcode')
      .addOrderBy('item.idesc', 'ASC')
      .limit(option.limit)
      .offset(option.offset)
      .getMany();
    return search;
  }

  async searchItem(
    searchQuery: string,
    option: BaseOptionParam = { limit: 10, offset: 0 }
  ): Promise<any> {
    this.logger.log('search search query ' + searchQuery);
    const search = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where('(item.iprod LIKE :iprod) OR (item.idesc LIKE :idesc) AND item.iactive =:iactive', {
        iprod: '%' + searchQuery + '%',
        idesc: '%' + searchQuery + '%',
        iactive: 'Y',
      })

      .limit(option.limit)
      .offset(option.offset)
      .getMany();
    return search;
  }

  async searchItemInfo(
    searchQuery: string,
    option: BaseOptionParam = { take: 10, skip: 0 }
  ): Promise<any> {
    this.logger.log('search search query ' + searchQuery);
    const search = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where('(item.iprod LIKE :iprod) OR (item.idesc LIKE :idesc) AND item.iactive =:iactive', {
        iprod: '%' + searchQuery + '%',
        idesc: '%' + searchQuery + '%',
        iactive: 'Y',
      })
      .take(option.take)
      .skip(option.skip)
      .orderBy(option.order)
      .getMany();
    return search;
  }

  async getAllDiscountByPromotion(barcode: string, warehouseCode?: string, seq?: string) {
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

  async getAllSetByPromotion(warehouseCode: string, setid?: string, barcode?: string) {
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

    return await queryCommand.orderBy('s.setid', 'DESC').getMany();
  }

  async getAllExchangeByPromotion(warehouseCode: string, barcode?: string) {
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
      .leftJoin('u.unit_info_main', 'unit_info_main') // Join unit_info_main
      .addSelect('unit_info_main.untdesc')
      .leftJoin('u.product', 'product')
      .addSelect('product.idesc')
      .andWhere('u.iprod = :barcode', { barcode })
      .orderBy('u.unitseq', 'ASC');

    return await queryCommand.getMany();
  }

  async getMultiBarcodeByParcode(
    parcode: string
    // option: BaseOptionParam = {},
  ) {
    // this.logger.log('find parcode ' + parcode);
    return (
      this.itemBarcodeRepository
        .createQueryBuilder('item_barcode')
        .select('item_barcode.barcode')
        // .addSelect('item_barcode.parcode')
        .where('item_barcode.parcode = :parcode', { parcode: parcode })
        .getMany()
    );
  }

  async getItemFromBarcode(barcode: string) {
    return this.itemRepository
      .createQueryBuilder('i')
      .select('iprod')
      .addSelect('idesc')
      .addSelect('ib.barcode', 'barcode')
      .addSelect('ib.parcode', 'parcode')
      .leftJoin('item_barcode', 'ib', 'ib.parcode = i.iprod')
      .where('ib.barcode = :barcode', { barcode: barcode })
      .andWhere('ib.baractive = :active', { active: 'Y' })
      .groupBy('ib.parcode')
      .execute();
  }

  async getItemFromListBarcode(list_barcode: string[]) {
    return this.itemBarcodeRepository
      .createQueryBuilder('ib')
      .select('ib.barcode', 'barcode')
      .addSelect('ib.parcode', 'parcode')
      .addSelect('iprod')
      .addSelect('idesc')
      .leftJoin('item', 'i', 'ib.parcode = i.iprod')
      .where('ib.barcode in (:list_barcode)', { list_barcode: list_barcode })
      .andWhere('ib.baractive = :active', { active: 'Y' })
      .execute();
  }

  async getLineDiscountByWhsCode(whsCode: string) {
    return this.itemLineDiscountRepository
      .createQueryBuilder('item_line_discount')
      .where('item_line_discount.ldwhs = :whsCode', { whsCode: whsCode })
      .getMany();
  }

  async updateLineDiscountCreditByWhsCode(whsCode: string, ldgroup: string, creditLimit: number) {
    return this.itemLineDiscountRepository
      .createQueryBuilder('discount')
      .update(ItemLineDiscountEntity)
      .set({ ldcreditlimit: creditLimit })
      .where('item_line_discount.ldwhs = :whsCode', { whsCode: whsCode })
      .andWhere('item_line_discount.ldgroup = :ldgroup', { ldgroup: ldgroup })
      .execute();
  }

  async updateCnsup(cnsup: Cnsup[]) {
    const ids = cnsup.map((item) => `'${item._id}'`).join(',');
    const cases = cnsup
      .map((item) => `WHEN iprod = '${item._id}' THEN '${item.is_returnable ? '01' : '02'}'`)
      .join(' ');
    const sql = `
      UPDATE item
      SET cncode = CASE ${cases} END
      WHERE iprod IN (${ids})
    `;
    await this.myposConnection.query(sql);
    return { success: true };
  }
  async getItemAndUnitByBarcode(barcode: string) {
    const item = await this.itemRepository
      .createQueryBuilder('item')
      .where('item.iprod = :barcode', { barcode: barcode })
      .getOne();
    if (!item) {
      return null;
    }
    const unit = await this.unitRepository
      .createQueryBuilder('unit')
      .where('unit.iprod = :barcode', { barcode: barcode })
      .getOne();
    if (!unit) {
      return null;
    }
    return {
      ...item,
      unit: unit,
    };
  }

  async getItemPriceChangeHistory(barcode: string): Promise<[number, any]> {
    const sql = `
      SELECT * 
      FROM item_price_change_history
      WHERE ipch_new_price > ipch_old_price AND ipch_iprod = '${barcode}'
      ORDER BY ipch_update DESC
      LIMIT 1
    `;

    const result = await this.myposConnection.query(sql);
    return result.length > 0 ? [HttpStatus.OK, result[0]] : [HttpStatus.NOT_FOUND, null];
  }
}
