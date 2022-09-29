import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { NumberHelper } from 'src/helpers/number.helper';
import { BlDetailEntity } from '../../../modules/bills/entities/bl-detail.entity';
import { BlHeaderEntity } from '../../../modules/bills/entities/bl-header.entity';
import { ItemBarcodeEntity } from '../../../modules/items/entities/item-barcode.entity';
import { ItemEntity } from '../../../modules/items/entities/item.entity';
import { ProductsService } from '../../../modules/products/products.service';
import { PromotionsItemFreeService } from '../../../modules/promotions/services/promotions-item-free.service';
import { PromotionsItemMemberService } from '../../../modules/promotions/services/promotions-item.member.service';
import { Connection, In, QueryRunner } from 'typeorm';
import { CreateSaleOrderItemDto } from '../dto';
import { BlDetailHistoryEntity } from '../entities/bld-acc.entity';
import { OrderSalesService } from '../order-sales.service';
import { DateHelper } from '../../../helpers/date.helper';
import { PromotionsItemStepDiscountService } from '../../../modules/promotions/services/promotions-item-step-discount.service';
import { PromotionsItemExchangeService } from '../../../modules/promotions/services/promotions-item-exchange.service';
import { PromotionsItemSetService } from '../../../modules/promotions/services/promotions-item-set.service';

@Injectable()
export class OrdersItemsService {
  private logger = new Logger(OrdersItemsService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly promotionsItemFreeService: PromotionsItemFreeService,
    private readonly productsService: ProductsService,
    private readonly orderSalesService: OrderSalesService,
    private readonly promotionsItemMemberService: PromotionsItemMemberService,
    private readonly promotionsItemStepDiscountService: PromotionsItemStepDiscountService,
    private readonly promotionsItemExchangeService: PromotionsItemExchangeService,
    private readonly promotionsItemSetService: PromotionsItemSetService
  ) {}

  async addOrderItem(orderNo: string, createSaleOrderItemDto: CreateSaleOrderItemDto) {
    const { sale_qty, unit_conversion, barcode, line_type } = createSaleOrderItemDto;

    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [foundOrder, orderSaleDetails, product] = await Promise.all([
        this.orderSalesService.getOrderNew(orderNo, queryRunner),
        this.orderSalesService.getOrderItemsNew(orderNo, queryRunner),
        this.productsService.getProductWithBarcodeOnlyActive(barcode),
        this.orderSalesService.checkOrderCompleted(orderNo),
      ]);

      if (!foundOrder) {
        throw new ForbiddenException('Order ' + orderNo + ' not found');
      }

      if (!product) {
        throw new ForbiddenException('Product ' + barcode + ' not found');
      }

      // await this.orderSalesService.checkOrderCompleted(foundOrder.sono);

      this.orderSalesService.checkLimitQty(orderNo, parseFloat(sale_qty));

      const { sono, sotowhs, cstcode } = foundOrder;
      const { untcode, ipunit3, iacst } = product;

      const price = +ipunit3;
      const cost = +iacst;
      const unitCode = untcode;
      const saleQty = sale_qty;
      const unitConversion = unit_conversion || 1.0;
      const saleWarehouse = sotowhs;
      const customerCode = cstcode;

      const countSeqNo = await this.countItems(orderNo, queryRunner);
      const nextSeqNo = NumberHelper.numberFormatPrefix000(countSeqNo + 1);

      const paramsNewItem: Partial<BlDetailEntity> = {
        iprod: barcode,
        sono: sono,
        soserlno: nextSeqNo,
        sopricunit: NumberHelper.numberFormat2digit(price) || '0.00',
        sopricdisc: '0.00',
        socstunit: NumberHelper.numberFormat2digit(cost) || '0.00',
        untcode: unitCode,
        untconv: NumberHelper.numberFormat2digit(unitConversion),
        qty: '0.00',
        soqty: NumberHelper.numberFormat2digit(parseFloat(saleQty)),
        solineamt: '0.00',
        soinserttime: DateHelper.getTime(),
        solinetype: 'N',
      };

      this.logger.debug(`After set default`, paramsNewItem);
      // default
      paramsNewItem.solineamt = NumberHelper.numberFormat2digit(this.sumItemAmount(paramsNewItem));
      paramsNewItem.qty = NumberHelper.numberFormat2digit(this.sumItemQty(paramsNewItem));

      this.logger.debug(`Before check Promotion`, paramsNewItem);
      /**
       *
       *
       *  -- "N"= สินค้าที่ขายปกติ
          -- "B"= สินค้าบุฟเฟต์
          -- "D"= สินค้าลดราคา
          -- "E"= สินค้าแลกซื้อ
          -- "S"= สินค้าชุด/จับคู่
          -- "H"= สินค้าราคาสมาชิก
          -- "P"= สินค้าลดพิเศษ
          -- "Z"= สินค้าแจก
       **/

      // "S"= สินค้าชุด/จับคู่
      // if (line_type === 'S') {
      //   this.logger.log(`Product Set ${barcode}`);
      //   const foundSets = await this.itemsService.getAllSetByPromotion(
      //     saleWarehouse,
      //     null,
      //     barcode
      //   );

      //   const sets = await this.itemsService.getAllSetByPromotion(
      //     foundSets[0]?.setwhs,
      //     foundSets[0].setid
      //   );
      //   const barcodes = sets.map((s) => s.setprod);
      //   const foundProducts = await queryRunner.manager
      //     .createQueryBuilder(ItemEntity, 'item')
      //     .select('item_barcode.parcode', 'parcode')
      //     .addSelect('item_barcode.barcode', 'barcode')
      //     .addSelect('item.untcode', 'untcode')
      //     .addSelect('item.ipunit3', 'ipunit3')
      //     .addSelect('item.iacst', 'iacst')
      //     // .select(['iprod', 'untcode', 'ipunit3', 'iacst'])
      //     .leftJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
      //     .andWhere('item_barcode.barcode IN (:barcodes)', { barcodes: barcodes })
      //     .getRawMany<{
      //       parcode: string;
      //       barcode: string;
      //       untcode: string;
      //       ipunit3: string;
      //       iacst: string;
      //     }>();

      //   const newSets = sets.map((s, nextIndex) => {
      //     const product = foundProducts.find((p) => p.barcode === s.setprod);
      //     if (!product) throw new ForbiddenException('Product not found');

      //     const price = s.setprice;
      //     const cost = product.iacst;
      //     const itemQty = s.setqty;
      //     // const itemQty = parseFloat(saleQty) * parseFloat(unitConversion.toString());
      //     const itemAmount =
      //       parseFloat(saleQty) * (parseFloat(price.toString()) - parseFloat(priceDiscount));
      //     const nextSeqNo = NumberHelper.numberFormatPrefix000(countSeqNo + 1 + nextIndex);
      //     const paramsNewItem: Partial<BlDetailEntity> = {
      //       iprod: s.setprod,
      //       sono: sono,
      //       soserlno: nextSeqNo,
      //       sopricunit: NumberHelper.numberFormat2digit(price),
      //       sopricdisc: priceDiscount,
      //       socstunit: NumberHelper.numberFormat2digit(parseFloat(cost)),
      //       untcode: unitCode,
      //       untconv: NumberHelper.numberFormat2digit(unitConversion),
      //       qty: NumberHelper.numberFormat2digit(itemQty),
      //       soqty: NumberHelper.numberFormat2digit(parseFloat(saleQty)),
      //       solineamt: NumberHelper.numberFormat2digit(itemAmount),
      //       soinserttime: DateHelper.getTime(),
      //       solinetype: line_type.toUpperCase(), // S
      //     };

      //     return paramsNewItem;
      //   });

      // const resCreateDetail = await queryRunner.manager.insert(BlDetailEntity, newSets);

      // if (resCreateDetail?.raw?.affectedRows < 1) {
      //   throw new InternalServerErrorException('something wrong create item detail');
      // }

      // const newSoLineAmount = newSets.reduce((sum, line) => {
      //   return sum + parseFloat(line.solineamt);
      // }, 0.0);

      // const lastTotalAmount = orderSaleDetails.reduce(
      //   (sum, d) => parseFloat(d.solineamt) + sum,
      //   0.0
      // );
      // const nextTotalAmount = lastTotalAmount + newSoLineAmount;

      // this.logger.log(`Order ${orderNo} new total amount ${newSoLineAmount}`);
      // await this.updateSummaryAmountToOrder(orderNo, nextTotalAmount, queryRunner);
      // await this.updateTotalSummaryToOrder(orderNo, queryRunner);

      // const seqNos = newSets.map((s) => s.soserlno);
      // const response = await queryRunner.manager.find(BlDetailEntity, {
      //   sono: orderNo,
      //   soserlno: In(seqNos),
      // });

      //   await queryRunner.commitTransaction();

      //   // return response;
      // }

      const paramsNewItems = await this.promotionRetail(
        foundOrder,
        paramsNewItem,
        line_type,
        queryRunner
      );

      paramsNewItems.map((item) => {
        // re sum
        item.solineamt = NumberHelper.numberFormat2digit(this.sumItemAmount(item));
        item.qty = NumberHelper.numberFormat2digit(this.sumItemQty(item));
        item.soinserttime = DateHelper.getTime();
      });

      this.logger.debug(`After check Promotion`, paramsNewItem);

      const newSoLineAmount = paramsNewItems.reduce((sum, line) => {
        return sum + parseFloat(line.solineamt);
      }, 0.0);

      const lastTotalAmount = orderSaleDetails.reduce(
        (sum, d) => parseFloat(d.solineamt) + sum,
        0.0
      );
      const nextTotalAmount = lastTotalAmount + newSoLineAmount;
      const toInsert: Partial<BlDetailEntity>[] = [...paramsNewItems];

      const created = await queryRunner.manager.insert(BlDetailEntity, toInsert);
      // const created = await queryRunner.manager.insert(BlDetailEntity, paramsNewItem);
      if (created?.raw?.affectedRows < 1) {
        // throw new InternalServerErrorException('something wrong create item detail');
      }

      this.logger.log(`Order ${orderNo} new total amount ${newSoLineAmount}`);
      await this.orderSalesService.updateSummaryAmountToOrder(
        orderNo,
        nextTotalAmount,
        queryRunner
      );
      await this.orderSalesService.updateTotalSummaryToOrder(orderNo, queryRunner);

      let response = null;

      if (toInsert.length < 2) {
        response = await queryRunner.manager.findOne(BlDetailEntity, {
          sono: orderNo,
          iprod: barcode,
          soserlno: nextSeqNo,
        });
      } else {
        response = await queryRunner.manager.find(BlDetailEntity, {
          sono: orderNo,
          soserlno: In(toInsert.map((param) => param.soserlno)),
        });
      }

      await queryRunner.commitTransaction();

      return response;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();

      const ERROR_CODE = {
        ER_DUP_ENTRY: new HttpException('duplicate id', HttpStatus.CONFLICT),
      };

      throw (
        ERROR_CODE[error?.code || error.status] ??
        new HttpException(
          error?.message || `INTERNAL_SERVER_ERROR`,
          error?.status || HttpStatus.INTERNAL_SERVER_ERROR
        )
      );
    } finally {
      await queryRunner.release();
    }
  }

  getItems() {
    throw new Error('Not Implement');
  }

  getItem() {
    throw new Error('Not Implement');
  }

  async countItems(orderNo: string, queryRunner?: QueryRunner): Promise<number> {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    let countSeqNo = await queryBuilder.count(BlDetailEntity, {
      where: { sono: orderNo },
    });

    if (countSeqNo < 1) {
      countSeqNo = await queryBuilder.count(BlDetailHistoryEntity, {
        where: { sono: orderNo },
      });
    }

    return countSeqNo;
  }

  async promotionRetail(
    order: Partial<BlHeaderEntity>,
    newOrderItem: Partial<BlDetailEntity>,
    lineType: string,
    queryRunner?: QueryRunner
  ) {
    /**
          -- "N"= สินค้าที่ขายปกติ
          -- "B"= สินค้าบุฟเฟต์
          -- "D"= สินค้าลดราคา
          -- "E"= สินค้าแลกซื้อ
          -- "S"= สินค้าชุด/จับคู่
          -- "H"= สินค้าราคาสมาชิก

          -- "P"= สินค้าลดพิเศษ
          -- "Z"= สินค้าแจก
    **/

    const allowedTypes = ['N', 'D', 'E', 'S', 'H'];
    const _newOrderItem = { ...newOrderItem };
    const _newOrderItems = [];
    const warehouseCode = order.sotowhs;
    const barcode = _newOrderItem.iprod;
    const customerCode = order.cstcode;

    const price = +_newOrderItem.sopricunit;
    const saleQty = +_newOrderItem.soqty;
    // let priceDiscount = +_newOrderItem.sopricdisc;

    const [productOnlyMember] = await Promise.all([
      this.promotionsItemMemberService.getProductForMemberActive(
        barcode,
        warehouseCode,
        queryRunner
      ),
    ]);
    const guestCustomer = '0000' || '00000';
    const isCustomerMember = customerCode !== guestCustomer;
    const isProductForMember = productOnlyMember?.member_barcode === barcode ? true : false;

    if (isCustomerMember && isProductForMember) {
      _newOrderItem.solinetype = 'H';
      const discountPercent = +productOnlyMember?.member_discount || 0.0;
      let discountAmount = 0;
      if (discountPercent > 1) {
        discountAmount = this.orderSalesService.calculateDiscountPercentToBath(
          price,
          discountPercent
        );
      }

      // priceDiscount = discountAmount;
      _newOrderItem.sopricdisc = NumberHelper.numberFormat2digit(discountAmount) || '0.00';
    }

    // "D"= สินค้าลดราคา
    if (lineType === 'D') {
      // this.logger.log(`Product Discount ${barcode}`);
      const _price = await this.promotionsItemStepDiscountService.getPricePromotionTypeD(
        barcode,
        price,
        warehouseCode,
        saleQty,
        queryRunner
      );
      _newOrderItem.solinetype = 'D';
      _newOrderItem.sopricunit = NumberHelper.numberFormat2digit(_price);
      // newOrderItem.qty = NumberHelper.numberFormat2digit(itemQty);
      // _newOrderItem.solineamt = NumberHelper.numberFormat2digit(this.sumItemAmount(_newOrderItem));
    }

    if (lineType === 'E') {
      // this.logger.log(`Product Exchange ${barcode}`);
      const exchange = await this.promotionsItemExchangeService.getAllItemExchanges(
        warehouseCode,
        barcode
      );
      if (!exchange || exchange.length === 0)
        throw new ForbiddenException(`Promotion exchange ${barcode} Not Found`);

      const _price = exchange[0].iepricunit;

      _newOrderItem.solinetype = 'E';
      _newOrderItem.sopricunit = NumberHelper.numberFormat2digit(_price) || '0.00';
      // _newOrderItem.solineamt = NumberHelper.numberFormat2digit(this.sumItemAmount(_newOrderItem));
    }

    // "S"= สินค้าชุด/จับคู่
    if (lineType === 'S') {
      this.logger.log(`Product Set ${barcode}`);
      const foundSets = await this.promotionsItemSetService.getAllSet(warehouseCode, barcode);
      if (foundSets.length > 0) {
        const sets = await this.promotionsItemSetService.getAllSetBySetId(
          warehouseCode,
          foundSets[0].setid
        );
        const lastSeqNo = +_newOrderItem.soserlno;

        const barcodes = sets.map((s) => s.setprod);
        const foundProducts = await this.productsService.getProductWithListBarcodeOnlyActive(
          barcodes,
          queryRunner
        );

        sets.forEach((s, nextIndex) => {
          const product = foundProducts.find((p) => p.barcode === s.setprod);
          if (!product) throw new NotFoundException(`Product ${s.setprod} not found`);

          const barcode = s.setprod;

          const cost = product.iacst;
          const saleQty = s.setqty;

          const price = s.setprice / saleQty; // set price / set qty

          const unitOfMeasure = product.untcode;
          // const unitOfConvention = +product.untconv || 1.0;

          const nextSeqNo = NumberHelper.numberFormatPrefix000(lastSeqNo + 1 + nextIndex);
          const params: Partial<BlDetailEntity> = {
            ..._newOrderItem,
            iprod: barcode,
            solinetype: 'S',
            soserlno: nextSeqNo,
            sopricunit: NumberHelper.numberFormat2digit(price),
            socstunit: NumberHelper.numberFormat2digit(parseFloat(cost)),
            untcode: unitOfMeasure,
            // untconv: NumberHelper.numberFormat2digit(unitOfConvention),
            soqty: NumberHelper.numberFormat2digit(saleQty),
            soinserttime: DateHelper.getTime(),
          };

          _newOrderItems.push(params);

          // return params;
        });

        return _newOrderItems;
      }

      this.logger.warn(`Promotion set with product ${barcode} not found`);
    }

    // "Z" = item free
    if (lineType === 'Z') {
      this.logger.log(`Product Free ${barcode}`);
      const itemFrees = await this.promotionsItemFreeService.getItemsBySaleSku(
        barcode,
        warehouseCode
      );

      if (itemFrees.length > 0) {
        console.table(itemFrees);

        const lastSeqNo = +_newOrderItem.soserlno;

        const freeBarcodes = itemFrees.map((item) => item.free_sku);

        const productsFound = await this.productsService.getProductWithListBarcodeOnlyActive(
          freeBarcodes,
          queryRunner
        );

        // const nextSeqNo = NumberHelper.numberFormatPrefix000(lastSeqNo + 1);

        const params: Partial<BlDetailEntity> = {
          ..._newOrderItem,
          iprod: barcode,
          solinetype: 'Z',
          // soserlno: nextSeqNo,
          // sopricunit: NumberHelper.numberFormat2digit(price),
          // socstunit: NumberHelper.numberFormat2digit(parseFloat(cost)),
          // untcode: unitOfMeasure,
          // untconv: NumberHelper.numberFormat2digit(unitOfConvention),
          // soqty: NumberHelper.numberFormat2digit(saleQty),
          soinserttime: DateHelper.getTime(),
        };

        _newOrderItems.push(params);

        itemFrees.forEach((item, nextIndex) => {
          const product = productsFound.find((p) => p.barcode === item.free_sku);
          if (!product) throw new NotFoundException(`Product ${item.free_sku} not found`);
          const nextSeqNo = NumberHelper.numberFormatPrefix000(lastSeqNo + 1 + nextIndex);

          const barcode = product.barcode;

          const cost = product.iacst;
          const saleQty = item.free_qty;

          const price = 0; // price = 0

          const unitOfMeasure = product.untcode;

          const params: Partial<BlDetailEntity> = {
            ..._newOrderItem,
            iprod: barcode,
            solinetype: 'Z',
            soserlno: nextSeqNo,
            sopricunit: NumberHelper.numberFormat2digit(price),
            socstunit: NumberHelper.numberFormat2digit(parseFloat(cost)),
            untcode: unitOfMeasure,
            // untconv: NumberHelper.numberFormat2digit(unitOfConvention),
            soqty: NumberHelper.numberFormat2digit(saleQty),
            soinserttime: DateHelper.getTime(),
          };

          _newOrderItems.push(params);
        });

        return _newOrderItems;
      }

      this.logger.warn(`Promotion free with product ${barcode} not found`);
    }

    _newOrderItems.push(_newOrderItem);
    return _newOrderItems;
  }

  // TODO: to helpers function
  sumItemAmount(orderItem: Partial<BlDetailEntity>): number {
    const price = +orderItem.sopricunit,
      saleQty = +orderItem.soqty,
      discount = +orderItem.sopricdisc;
    this.logger.debug(`sumItemAmount ${price}`, orderItem);

    if (orderItem.solinetype === 'S') {
      return Math.round((price - discount) * saleQty);
    }
    // item price per unit
    return (price - discount) * saleQty;
  }

  // TODO: to helpers function
  sumItemQty(orderItem: Partial<BlDetailEntity>) {
    return parseFloat(orderItem.soqty) * parseFloat(orderItem.untconv);
  }
}
