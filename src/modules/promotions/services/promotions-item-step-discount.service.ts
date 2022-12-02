import { Injectable, Logger } from '@nestjs/common';
import { ItemMember } from 'src/modules/item-members/entities/item-member.entity';
import { ItemDiscountEntity } from 'src/modules/items/entities/item-discount.entity';
import { ItemDiscountRepository } from 'src/modules/items/repositories/item-discount.repository';
import { Connection, QueryRunner } from 'typeorm';

@Injectable()
export class PromotionsItemStepDiscountService {
  private readonly logger = new Logger(PromotionsItemStepDiscountService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly itemDiscountRepository: ItemDiscountRepository
  ) {}

  async getItemDiscounts(
    barcode: string,
    warehouseCode?: string,
    seq?: string,
    queryRunner?: QueryRunner
  ) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const queryCommand = queryBuilder.createQueryBuilder(ItemDiscountEntity, 'item_discount');

    if (barcode) {
      queryCommand.where('item_discount.idprod = :barcode', { barcode });
    }

    if (warehouseCode) {
      queryCommand.andWhere('item_discount.idwhs = :warehouseCode', { warehouseCode });
    }

    if (seq) {
      queryCommand.andWhere('item_discount.idseq = :seq', { seq });
    }

    return queryCommand.getMany();
  }

  async getPricePromotionTypeD(
    barcode: string,
    price: number,
    warehouseCode: string,
    saleQty: number,
    queryRunner?: QueryRunner
  ) {
    this.logger.log(`Check ${barcode} for item Discount `);
    const itemDiscount = await this.getItemDiscounts(barcode, warehouseCode, null, queryRunner);
    let newPrice = price;
    if (!itemDiscount || itemDiscount.length < 1) {
      return newPrice;
    }

    const maxPrice = itemDiscount[itemDiscount.length - 1].idprice;

    const newPriceDiscount = itemDiscount.find(
      (discount) => saleQty >= discount.idfqty && saleQty <= discount.idtqty
    );

    if (!newPriceDiscount) {
      newPrice = maxPrice;
      const priceNumber = parseFloat(newPrice.toString());
      this.logger.log(`Promotion Discount for ${barcode} sale qty ${saleQty} price ${priceNumber}`);
      return priceNumber;
    }

    // TODO: discount = math.abs(priceUnit3 - discount.idprice)
    // TODO: price = priceUnit3

    newPrice = newPriceDiscount.idprice;
    const priceNumber = parseFloat(newPrice.toString());
    this.logger.log(`Promotion Discount for ${barcode} sale qty ${saleQty} price ${priceNumber}`);
    return priceNumber;
  }

  async getDiscountFromPromotionTypeD(
    barcode: string,
    price: number,
    warehouseCode: string,
    saleQty: number,
    queryRunner?: QueryRunner
  ) {
    this.logger.log(`Check ${barcode} for item Discount `);
    const itemDiscount = await this.getItemDiscounts(barcode, warehouseCode, null, queryRunner);

    let newDiscount = 0.0;
    if (!itemDiscount || itemDiscount.length < 1) {
      return newDiscount;
    }

    const maxDiscount = Math.abs(price - itemDiscount[itemDiscount.length - 1].idprice);

    const newPriceDiscount = itemDiscount.find(
      (discount) => saleQty >= discount.idfqty && saleQty <= discount.idtqty
    );

    if (!newPriceDiscount) {
      newDiscount = maxDiscount;
      const priceNumber = parseFloat(newDiscount.toString());
      this.logger.log(`Promotion Discount for ${barcode} sale qty ${saleQty} price ${priceNumber}`);
      return priceNumber;
    }

    newDiscount = Math.abs(price - newPriceDiscount.idprice);
    const priceNumber = parseFloat(newDiscount.toString());
    this.logger.log(`Promotion Discount for ${barcode} sale qty ${saleQty} price ${priceNumber}`);
    return priceNumber;
  }
}
