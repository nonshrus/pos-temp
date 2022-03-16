import { Injectable } from '@nestjs/common';
import { ItemGroupEntity } from 'src/modules/item-groups/entities/item-group.entity';
import { ItemMember } from 'src/modules/item-members/entities/item-member.entity';
import { ItemBarcodeEntity } from 'src/modules/items/entities/item-barcode.entity';
import { ItemBrandEntity } from 'src/modules/items/entities/item-brand.entity';
import { ItemUnitEntity } from 'src/modules/items/entities/item-unit.entity';
import { ItemEntity, ItemUnit } from 'src/modules/items/entities/item.entity';
import { ItemBarcodeRepository } from 'src/modules/items/repositories/item-barcode.repository';
import { ItemDiscountRepository } from 'src/modules/items/repositories/item-discount.repository';
import { ItemExchangeRepository } from 'src/modules/items/repositories/item-exchange.repository';
import { ItemLineDiscountRepository } from 'src/modules/items/repositories/item-line-discount.repository';
import { ItemSetRepository } from 'src/modules/items/repositories/item-set.repository';
import { ItemRepository } from 'src/modules/items/repositories/item.repository';
import { UnitRepository } from 'src/modules/items/repositories/unit.repository';
import { Connection } from 'typeorm';
import { ProductOnlyMember } from './model/product.model';

@Injectable()
export class ProductsService {
  constructor(
    private readonly myposConnection: Connection,
    private readonly itemRepository: ItemRepository,
    private readonly itemDiscountRepository: ItemDiscountRepository,
    private readonly itemSetRepository: ItemSetRepository,
    private readonly itemExchangeRepository: ItemExchangeRepository,
    private readonly itemBarcodeRepository: ItemBarcodeRepository,
    private readonly unitRepository: UnitRepository,
    private readonly itemLineDiscountRepository: ItemLineDiscountRepository,
  ) {}

  getAllProducts(options = { skip: 0, take: 20 }) {
    return this.itemRepository.find({
      skip: options.skip,
      take: options.take,
      relations: ['unit', 'brand', 'group'],
    });
  }

  async getProductWithBarcode(barcode: string): Promise<ItemEntity> {
    return (
      this.myposConnection.manager
        .createQueryBuilder(ItemEntity, 'item')
        .select([
          'iprod',
          'idesc',
          'ipunit3',
          'iacst',
          'untcode',
          'brncode',
          'igrcode',
          'iactive',
          'istatus',
        ])
        // .addSelect('item.iprod', 'iprod')
        // .addSelect('item.idesc', 'idesc')
        // .addSelect('item.ipunit3', 'ipunit3')
        // .addSelect('item.iacst', 'iacst')
        // .addSelect('item.untcode', 'untcode')
        // .addSelect('item.brncode', 'brncode')
        // .addSelect('item.igrcode', 'igrcode')
        // .addSelect('item.iactive', 'iactive')
        // .addSelect('item.istatus', 'istatus')
        // .addSelect('item_unit.untcode')
        .leftJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
        // .innerJoin(ItemUnitEntity, 'item_unit', 'item.untcode = item_unit.untcode')
        .andWhere('item_barcode.barcode = :barcode', { barcode: barcode })
        .getRawOne()
    );
  }

  async getProductUnit(unitCode: string) {
    return this.myposConnection.manager
      .createQueryBuilder(ItemUnitEntity, 'unit')
      .where({ untcode: unitCode })
      .getOne();
  }

  async getProductGroup(groupCode: string) {
    return this.myposConnection.manager
      .createQueryBuilder(ItemGroupEntity, 'group')
      .where({ igrcode: groupCode })
      .getOne();
  }

  async getProductBrand(brandCode: string) {
    return this.myposConnection.manager
      .createQueryBuilder(ItemBrandEntity, 'brand')
      .where({ brncode: brandCode })
      .getOne();
  }

  async getProductsOnlyMember(warehouseCode: string, options = { skip: 0, take: 20 }) {
    const products = await this.getPriceDiscountsOnlyMember(warehouseCode, options);

    const withProduct = await Promise.all(
      products.map(async (product) => {
        const fountProduct = await this.getProductWithBarcode(product.member_barcode);

        const [unit, group, brand] = await Promise.all([
          this.getProductUnit(fountProduct.untcode),
          this.getProductGroup(fountProduct.igrcode),
          this.getProductBrand(fountProduct.brncode),
        ]);

        const priceOnlyMember =
          parseFloat(fountProduct.ipunit3.toString()) - parseFloat(product.member_discount);
        const discountPercent = parseFloat(product.member_discount);
        const memberPrice = {
          price_only_member: priceOnlyMember,
          discount_percent: discountPercent,
        };
        return {
          ...fountProduct,
          iprod: product.member_barcode,
          member_price: memberPrice,
          unit,
          group,
          brand,
        };
      }),
    );

    return withProduct;
  }

  async getPriceDiscountsOnlyMember(warehouseCode: string, options = { skip: 0, take: 20 }) {
    const priceDiscountOnlyMember = await this.myposConnection.manager.find(ItemMember, {
      where: {
        member_warehouse: warehouseCode,
      },
      skip: options.skip,
      take: options.take,
      order: { member_barcode: 'ASC' },
    });

    return priceDiscountOnlyMember;
  }
}
