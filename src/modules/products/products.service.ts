import { Injectable, Logger } from '@nestjs/common';
import { NumberHelper } from '../../helpers/number.helper';
import { ItemGroupEntity } from '../../modules/item-groups/entities/item-group.entity';
import { ItemMember } from '../../modules/item-members/entities/item-member.entity';
import { ItemBarcodeEntity } from '../../modules/items/entities/item-barcode.entity';
import { ItemBrandEntity } from '../../modules/items/entities/item-brand.entity';
import { ItemUnitEntity } from '../../modules/items/entities/item-unit.entity';
import { ItemEntity, ItemUnit } from '../../modules/items/entities/item.entity';
import { ItemBarcodeRepository } from '../../modules/items/repositories/item-barcode.repository';
import { ItemDiscountRepository } from '../../modules/items/repositories/item-discount.repository';
import { ItemExchangeRepository } from '../../modules/items/repositories/item-exchange.repository';
import { ItemLineDiscountRepository } from '../../modules/items/repositories/item-line-discount.repository';
import { ItemSetRepository } from '../../modules/items/repositories/item-set.repository';
import { ItemRepository } from '../../modules/items/repositories/item.repository';
import { UnitRepository } from '../../modules/items/repositories/unit.repository';
import { Connection, In, QueryRunner } from 'typeorm';
import { ItemTypeEntity } from '../item-types/entities/item-type.entity';
import { ProductMemberResponseDto } from './dto/product-member-response.dto';
import { ProductMemberDto } from './dto/product-member.dto';
import { ProductDto } from './dto/product.dto';
import { ProductsResponseDto } from './dto/products-response.dto';

@Injectable()
export class ProductsService {
  private logger = new Logger(ProductsService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly itemRepository: ItemRepository,
    private readonly itemDiscountRepository: ItemDiscountRepository,
    private readonly itemSetRepository: ItemSetRepository,
    private readonly itemExchangeRepository: ItemExchangeRepository,
    private readonly itemBarcodeRepository: ItemBarcodeRepository,
    private readonly unitRepository: UnitRepository,
    private readonly itemLineDiscountRepository: ItemLineDiscountRepository
  ) {}

  getAllProducts(options = { skip: 0, take: 20 }) {
    return this.itemRepository.find({
      skip: options.skip,
      take: options.take,
      relations: ['unit', 'brand', 'group'],
    });
  }

  async getProductWithBarcode(barcode: string): Promise<ItemEntity> {
    return this.myposConnection.manager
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
      .leftJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
      .andWhere('item_barcode.barcode = :barcode', { barcode: barcode })
      .andWhere('item_barcode.baractive = :active', { active: 'Y' })
      .getRawOne();
  }

  async getProductWithBarcodeOnlyActive(
    barcode: string,
    queryRunner?: QueryRunner
  ): Promise<{
    iprod: string;
    idesc: string;
    ipunit3: string;
    iacst: string;
    untcode: string;
    brncode: string;
    igrcode: string;
    iactive: string;
    istatus: string;
  }> {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    return queryBuilder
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
      .leftJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
      .andWhere('item_barcode.barcode = :barcode', { barcode: barcode })
      .andWhere('item_barcode.baractive = :active', { active: 'Y' })
      .andWhere('item.iactive = :active', { active: 'Y' })
      .getRawOne();
  }

  async getProductWithListBarcodeOnlyActive(
    barcodes: string[],
    queryRunner?: QueryRunner
  ): Promise<
    {
      barcode: string;
      parcode: string;
      idesc: string;
      ipunit3: string;
      iacst: string;
      untcode: string;
      brncode: string;
      igrcode: string;
      iactive: string;
      istatus: string;
      untconv: string;
    }[]
  > {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    return (
      queryBuilder
        .createQueryBuilder(ItemEntity, 'item')
        // .select([
        //   'iprod',
        //   'idesc',
        //   'ipunit3',
        //   'iacst',
        //   'untcode',
        //   'brncode',
        //   'igrcode',
        //   'iactive',
        //   'istatus',
        //   'untconv',
        // ])
        .select('item_barcode.parcode', 'parcode')
        .addSelect('item_barcode.barcode', 'barcode')
        .addSelect('item.idesc', 'idesc')
        .addSelect('item.untcode', 'untcode')
        .addSelect('item.brncode', 'brncode')
        .addSelect('item.igrcode', 'igrcode')
        .addSelect('item.ipunit3', 'ipunit3')
        .addSelect('item.iacst', 'iacst')
        .leftJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
        .andWhere('item_barcode.barcode IN (:barcodes)', { barcodes: barcodes })
        .andWhere('item_barcode.baractive = :active', { active: 'Y' })
        .andWhere('item.iactive = :active', { active: 'Y' })
        .getRawMany()
    );
  }

  isTypeMinimart(typeCode: string) {
    return typeCode === '02';
  }

  async getProductByBarcode(barcode: string): Promise<{
    barcode: string;
    parcode: string;
    product_name: string;
    price: string;
    cost: string;
    unit_code: string;
    brand_code: string;
    group_code: string;
    active: string;
    status: string;
  }> {
    this.logger.log(`Find Product ${barcode}`);
    return this.myposConnection.manager
      .createQueryBuilder(ItemEntity, 'item')
      .select('item_barcode.barcode', 'barcode')
      .addSelect('item_barcode.parcode', 'parcode')
      .addSelect('item.idesc', 'product_name')
      .addSelect('item.ipunit3', 'price')
      .addSelect('item.iacst', 'cost')
      .addSelect('item.untcode', 'unit_code')
      .addSelect('item.brncode', 'brand_code')
      .addSelect('item.igrcode', 'group_code')
      .addSelect('item.iactive', 'active')
      .addSelect('item.istatus', 'status')
      .leftJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
      .andWhere('item_barcode.barcode = :barcode', { barcode: barcode })
      .andWhere('item_barcode.baractive = :active', { active: 'Y' })
      .getRawOne();
  }

  async getProductUnit(unitCode: string) {
    return this.myposConnection.manager
      .createQueryBuilder(ItemUnitEntity, 'unit')
      .where({ untcode: unitCode, untactive: 'Y' })
      .getOne();
  }

  async getProductGroup(groupCode: string) {
    return this.myposConnection.manager
      .createQueryBuilder(ItemGroupEntity, 'group')
      .where({ igrcode: groupCode })
      .getOne();
  }

  async getProductType(typeCode: string) {
    return this.myposConnection.manager
      .createQueryBuilder(ItemTypeEntity, 'type')
      .where({ itycode: typeCode })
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
        const productPrice = parseFloat(fountProduct.ipunit3.toString());
        const discountPrice = Math.round(
          productPrice * (parseFloat(product.member_discount) / 100)
        );
        const priceOnlyMember = productPrice - discountPrice;
        const discountPercent = parseFloat(product.member_discount);

        const memberPrice = {
          price_only_member: NumberHelper.numberFormat2digit(priceOnlyMember),
          discount_percent: NumberHelper.numberFormat2digit(discountPercent),
          discount_price: NumberHelper.numberFormat2digit(discountPrice),
        };
        return {
          ...fountProduct,
          iprod: product.member_barcode,
          member_price: memberPrice,
          unit,
          group,
          brand,
        };
      })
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

  async getPriceDiscountOnlyMember(warehouseCode: string, barcode: string) {
    const priceDiscountOnlyMember = await this.myposConnection.manager.findOne(ItemMember, {
      where: {
        member_warehouse: warehouseCode,
        member_barcode: barcode,
      },
    });

    return priceDiscountOnlyMember;
  }

  async searchProductsOnlyMember(querySearch: string, warehouseCode: string) {
    const searchProductOnlyMemberWithBarcode: ProductMemberDto[] =
      await this.myposConnection.manager
        .createQueryBuilder(ItemEntity, 'item')
        .select('item.iprod', 'parcode')
        .addSelect('item_member.memprod', 'barcode')
        .addSelect('item.idesc', 'product_name')
        .addSelect('item.ipunit3', 'price')
        .addSelect('item.iacst', 'cost')
        .addSelect('item.untcode', 'unit_code')
        .addSelect('item.brncode', 'brand_code')
        .addSelect('item.igrcode', 'group_code')
        .addSelect('item.iactive', 'active')
        .addSelect('item.istatus', 'status')
        .addSelect('item_member.mempricepdisc', 'member_discount')
        .addSelect('item_member.memprodscore', 'member_point')
        .innerJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
        .innerJoin(ItemMember, 'item_member', 'item_member.memprod = item_barcode.barcode')
        .where('item_member.memwhs = :warehouseCode', { warehouseCode: warehouseCode })
        .andWhere('item_member.memprod LIKE :barcode', { barcode: `%${querySearch.trim()}` })
        .andWhere('item_barcode.baractive = :active', { active: 'Y' })
        .take(20)
        .getRawMany();

    const withProduct = await Promise.all(
      searchProductOnlyMemberWithBarcode.map(async (product) => {
        const [unit, group, brand] = await Promise.all([
          this.getProductUnit(product.unit_code),
          this.getProductGroup(product.group_code),
          this.getProductBrand(product.brand_code),
        ]);

        const productPrice = parseFloat(product.price.toString());
        const discountPrice = Math.round(
          productPrice * (parseFloat(product.member_discount) / 100)
        );
        const priceOnlyMember = productPrice - discountPrice;
        const discountPercent = parseFloat(product.member_discount);

        const memberPrice = {
          price_only_member: priceOnlyMember.toFixed(2),
          point_only_member: product.member_point.toString(),
          discount_percent: discountPercent.toFixed(2),
          discount_price: discountPrice.toFixed(2),
        };
        // const priceOnlyMember =
        //   parseFloat(product.price.toString()) - parseFloat(product.discount_percent);
        // const discountPercent = parseFloat(product.discount_percent);
        // const memberPrice = {
        //   price_only_member: priceOnlyMember.toString(),
        //   discount_percent: discountPercent.toString(),
        // };
        const productMemberResponse: ProductMemberResponseDto = {
          parcode: product.parcode,
          barcode: product.barcode,
          product_name: product.product_name,
          price: product.price,
          cost: product.cost,
          unit_code: product.unit_code,
          brand_code: product.brand_code,
          group_code: product.group_code,
          active: product.active,
          status: product.status,
          member_price: memberPrice,
          unit: { unit_code: unit.untcode, unit_name: unit.untdesc },
          group: { group_code: group.igrcode, group_name: group.igrdesc, type_code: group.itycode },
          brand: { brand_code: brand.brncode, brand_name: brand.brndesc },
        };
        return productMemberResponse;
      })
    );

    return withProduct;
  }

  async searchProducts(querySearch: string) {
    const searchProductWithBarcode: ProductDto[] = await this.myposConnection.manager
      .createQueryBuilder(ItemEntity, 'item')
      .select('item.iprod', 'parcode')
      .addSelect('item_barcode.barcode', 'barcode')
      .addSelect('item.idesc', 'product_name')
      .addSelect('item.ipunit3', 'price')
      .addSelect('item.iacst', 'cost')
      .addSelect('item.untcode', 'unit_code')
      .addSelect('item.brncode', 'brand_code')
      .addSelect('item.igrcode', 'group_code')
      .addSelect('item.iactive', 'active')
      .addSelect('item.istatus', 'status')
      .innerJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
      .andWhere('item_barcode.barcode LIKE :barcode', { barcode: `%${querySearch}` })
      .andWhere('item_barcode.baractive = :active', { active: 'Y' })
      .take(20)
      .getRawMany();

    const withProduct = await Promise.all(
      searchProductWithBarcode.map(async (product) => {
        const [unit, group, brand] = await Promise.all([
          this.getProductUnit(product.unit_code),
          this.getProductGroup(product.group_code),
          this.getProductBrand(product.brand_code),
        ]);

        const response: ProductsResponseDto = {
          parcode: product.parcode,
          barcode: product.barcode,
          product_name: product.product_name,
          price: product.price,
          cost: product.cost,
          unit_code: product.unit_code,
          brand_code: product.brand_code,
          group_code: product.group_code,
          active: product.active,
          status: product.status,
          unit: { unit_code: unit.untcode, unit_name: unit.untdesc },
          group: { group_code: group.igrcode, group_name: group.igrdesc, type_code: group.itycode },
          brand: { brand_code: brand.brncode, brand_name: brand.brndesc },
        };

        return response;
      })
    );

    return withProduct;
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
      .andWhere('u.unitactive = "Y"')
      .orderBy('u.unitseq', 'ASC');

    return await queryCommand.getMany();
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

  async getProductInfo(barcode: string) {
    const product: ProductDto = await this.myposConnection.manager
      .createQueryBuilder(ItemEntity, 'item')
      .select('item.iprod', 'parcode')
      .addSelect('item_barcode.barcode', 'barcode')
      .addSelect('item.idesc', 'product_name')
      .addSelect('item.ipunit3', 'price')
      .addSelect('item.iacst', 'cost')
      .addSelect('item.untcode', 'unit_code')
      .addSelect('item.brncode', 'brand_code')
      .addSelect('item.igrcode', 'group_code')
      .addSelect('item.iactive', 'active')
      .addSelect('item.istatus', 'status')
      .innerJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
      .where('item_barcode.barcode = :barcode', { barcode: barcode })
      .andWhere('item_barcode.baractive = :active', { active: 'Y' })
      .andWhere('item.iactive = :active', { active: 'Y' })
      .getRawOne();

    const unit = await this.getProductUnit(product.unit_code);
    // const [unit, group, brand] = await Promise.all([
    //   this.getProductUnit(product.unit_code),
    //   this.getProductGroup(product.group_code),
    //   this.getProductBrand(product.brand_code),
    // ]);
    const response: any = {
      parcode: product.parcode,
      barcode: product.barcode,
      product_name: product.product_name,
      price: product.price,
      cost: product.cost,
      unit_code: product.unit_code,
      // brand_code: product.brand_code,
      // group_code: product.group_code,
      // active: product.active,
      // status: product.status,
      unit: { unit_code: unit.untcode, unit_name: unit.untdesc },
      // group: { group_code: group.igrcode, group_name: group.igrdesc, type_code: group.itycode },
      // brand: { brand_code: brand.brncode, brand_name: brand.brndesc },
    };

    return response;
  }

  // const search = await this.itemBarcodeRepository
  //     .createQueryBuilder('item_barcode')
  //     .select('item_barcode.barcode')
  //     .addSelect('item_barcode.parcode')
  //     .addSelect('item', 'item')
  //     .leftJoin('item_barcode.item', 'item', 'item_barcode.parcode = item.iprod')
  //     .leftJoinAndSelect('item.unit', 'unit')
  //     .leftJoinAndSelect('item.brand', 'brand')
  //     .leftJoinAndSelect('item.group', 'group')
  //     .where('item_barcode.barcode = :barcode', {
  //       barcode: barcode,
  //     })
  //     .andWhere('item_barcode.baractive = :active', { active: 'Y' })
  //     .andWhere('item.iactive = :active', { active: 'Y' })
  //     .addOrderBy('item.idesc', 'ASC')
  //     .getOne();
}
