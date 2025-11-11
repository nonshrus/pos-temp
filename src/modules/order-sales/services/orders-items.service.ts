import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { NumberHelper } from '../../../helpers/number.helper';
import { BlDetailEntity } from '../../bills/entities/bl-detail.entity';
import { BlHeaderEntity } from '../../bills/entities/bl-header.entity';
import { ProductsService } from '../../products/products.service';
import { PromotionsItemFreeService } from '../../promotions/services/promotions-item-free.service';
import { PromotionsItemMemberService } from '../../promotions/services/promotions-item.member.service';
import { Connection, In, QueryRunner } from 'typeorm';
import { CreateSaleOrderItemDto, UpdateOrderItemDto } from '../dto';
import { BlDetailHistoryEntity } from '../entities/bld-acc.entity';
import { OrderSalesService } from '../order-sales.service';
import { DateHelper } from '../../../helpers/date.helper';
import { PromotionsItemStepDiscountService } from '../../promotions/services/promotions-item-step-discount.service';
import { PromotionsItemExchangeService } from '../../promotions/services/promotions-item-exchange.service';
import { PromotionsItemSetService } from '../../promotions/services/promotions-item-set.service';
import { OrdersItemsFreeService } from './orders-items-free.service';
import { OrderItemRepository } from '../repositories/order-item.repository';
import { OrdersItemsHelper } from '../helpers/orders-items.helper';
import { UnitEntity } from 'src/modules/items/entities/unit.entity';
import { ItemBarcodeEntity } from 'src/modules/items/entities/item-barcode.entity';
import { WholesaleService } from 'src/modules/whole-sale/whole-sale.service';
import { ItemEntity } from 'src/modules/items/entities/item.entity';

@Injectable()
export class OrdersItemsService {
  private logger = new Logger(OrdersItemsService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly promotionsItemFreeService: PromotionsItemFreeService,
    private readonly productsService: ProductsService,
    private readonly orderSalesService: OrderSalesService,
    private readonly wholesaleService: WholesaleService,
    private readonly promotionsItemMemberService: PromotionsItemMemberService,
    private readonly promotionsItemStepDiscountService: PromotionsItemStepDiscountService,
    private readonly promotionsItemExchangeService: PromotionsItemExchangeService,
    private readonly promotionsItemSetService: PromotionsItemSetService,
    private readonly ordersItemsFreeService: OrdersItemsFreeService,
    private readonly orderItemRepository: OrderItemRepository,
    private readonly ordersItemsHelper: OrdersItemsHelper
  ) {}

  async addOrderItem(orderNo: string, createSaleOrderItemDto: CreateSaleOrderItemDto) {
    // this.logger.log(
    //   `Order [${orderNo}] --> start process <-- add new order item ${JSON.stringify(
    //     createSaleOrderItemDto
    //   )}`
    // );
    const { sale_qty, unit_conversion, barcode } = createSaleOrderItemDto;

    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [foundOrder, orderSaleDetails, product] = await Promise.all([
        this.orderSalesService.getOrderNew(orderNo, queryRunner),
        this.orderSalesService.getOrderItemsNew(orderNo, queryRunner),
        this.productsService.getProductWithBarcodeOnlyActive(barcode),
        // this.orderSalesService.checkOrderCompleted(orderNo),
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

      const result = await this.myposConnection.query(
        `SELECT parcode FROM item_barcode WHERE barcode = ? and baractive = 'Y' LIMIT 1`,
        [barcode]
      );

      const parcode = result?.length > 0 ? result[0]?.parcode : barcode;

      const foundUnit = await this.myposConnection.query(
        `SELECT iprod, untcode, unitconv, unitp3 , unitp6 FROM unit WHERE iprod = ? AND unitconv <= ? AND unitconv > 0 ORDER BY unitconv DESC`,
        [parcode, 1]
      );

      const price = +ipunit3;
      const discount =
        cstcode !== '0000' &&
        Number(foundUnit[0]?.unitp6) > 0 &&
        Number(foundUnit[0]?.unitp6) > Number(foundUnit[0]?.unitp3)
          ? Math.abs(Number(ipunit3) - Number(foundUnit[0]?.unitp6))
          : 0;
      const cost = +iacst;
      const unitCode = untcode;
      const saleQty = sale_qty;
      const unitConversion = unit_conversion || 1.0;
      const warehouse = sotowhs;
      const customerCode = cstcode;

      const countSeqNo = await this.countItems(orderNo, queryRunner);
      const nextSeqNo = NumberHelper.numberFormatPrefix000(countSeqNo + 1);

      const paramsNewItem: Partial<BlDetailEntity> = {
        iprod: barcode,
        sono: sono,
        soserlno: nextSeqNo,
        sopricunit: NumberHelper.numberFormat2digit(price) || '0.00',
        sopricdisc: NumberHelper.numberFormat2digit(discount) || '0.00',
        socstunit: NumberHelper.numberFormat2digit(cost) || '0.00',
        untcode: unitCode,
        untconv: NumberHelper.numberFormat2digit(unitConversion),
        qty: '0.00',
        soqty: NumberHelper.numberFormat2digit(parseFloat(saleQty)),
        solineamt: '0.00',
        solinetype: 'N',
        sopricamt: '0.00',
        sodiscamt: '0.00',
      };

      // this.logger.debug(`After set default`, paramsNewItem);
      // default
      paramsNewItem.sopricamt =
        NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemTotalPrice(paramsNewItem)) ||
        '0.00';
      paramsNewItem.sodiscamt =
        NumberHelper.numberFormat2digit(
          Math.abs(this.ordersItemsHelper.sumItemTotalDiscount(paramsNewItem))
        ) || '0.00';
      paramsNewItem.solineamt =
        NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemAmount(paramsNewItem)) ||
        '0.00';
      paramsNewItem.qty =
        NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemQty(paramsNewItem)) || '0.00';

      // this.logger.debug(`Before check Promotion`, paramsNewItem);

      let paramsNewItems = await this.promotionRetail(
        foundOrder,
        orderSaleDetails,
        paramsNewItem,
        createSaleOrderItemDto,
        queryRunner
      );

      paramsNewItems = paramsNewItems.map((item) => {
        // re sum
        const _item = { ...item };
        _item.sopricamt =
          NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemTotalPrice(_item)) ||
          '0.00';
        _item.sodiscamt =
          NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemTotalDiscount(_item)) ||
          '0.00';
        _item.solineamt =
          NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemAmount(_item)) || '0.00';
        _item.qty =
          NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemQty(_item)) || '0.00';
        _item.soinserttime = DateHelper.getTime();

        return _item;
      });

      // this.logger.debug(`After check Promotion`, { orderSaleDetails });
      console.log('_newOrderItem', orderSaleDetails);
      // const newSoLineAmount = this.sumItemsNetAmount(paramsNewItems);
      const sumItemsPrice = this.ordersItemsHelper.sumItemsTotalPrice(
        orderSaleDetails,
        paramsNewItems
      );
      const sumItemsDiscount = this.ordersItemsHelper.sumItemsTotalDiscount(
        orderSaleDetails,
        paramsNewItems
      );
      // const newSoLineAmount = paramsNewItems.reduce((sum, line) => {
      //   return sum + parseFloat(line.solineamt);
      // }, 0.0);

      // const lastTotalAmount = orderSaleDetails.reduce(
      //   (sum, d) => parseFloat(d.solineamt) + sum,
      //   0.0
      // );
      // this.logger.log(`newSoLineAmount ${newSoLineAmount} lastTotalAmount ${lastTotalAmount}`);
      // const nextTotalAmount = lastTotalAmount + newSoLineAmount;
      const nextTotalAmount = this.ordersItemsHelper.sumItemsNetAmount(
        orderSaleDetails,
        paramsNewItems
      );
      const toInsert: Partial<BlDetailEntity>[] = [...paramsNewItems];

      const created = await queryRunner.manager.insert(BlDetailEntity, toInsert);
      // const created = await queryRunner.manager.insert(BlDetailEntity, paramsNewItem);
      if (created?.raw?.affectedRows < 1) {
        // throw new InternalServerErrorException('something wrong create item detail');
      }

      await this.orderSalesService.updateSumItemsTotalPriceToOrder(
        orderNo,
        sumItemsPrice,
        queryRunner
      );
      await this.orderSalesService.updateSumItemsTotalDiscountToOrder(
        orderNo,
        sumItemsDiscount,
        queryRunner
      );
      // this.logger.log(`Order ${orderNo} new total amount ${newSoLineAmount}`);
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
      // console.log(ERROR_CODE);
      throw (
        ERROR_CODE[error?.code || error.status] ??
        new HttpException(
          error?.response || error?.message || `INTERNAL_SERVER_ERROR`,
          error?.status || HttpStatus.INTERNAL_SERVER_ERROR
        )
      );
    } finally {
      this.logger.log(`Order [${orderNo}] --> end process <-- add new order item`);
      await queryRunner.release();
    }
  }

  async updateOrderItem(orderNo: string, seqNo: string, updateOrderItemDto: UpdateOrderItemDto) {
    const { sale_qty, line_type, unit_conversion, price_discount, unit_code } = updateOrderItemDto;

    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      // 1. Lock Header ก่อน
      const foundOrder = await queryRunner.manager.findOne(BlHeaderEntity, {
        where: { sono: orderNo },
        // lock: { mode: 'pessimistic_write' },
      });

      // 2. Lock Detail (แถวเฉพาะที่กำลังจะอัปเดต)
      const foundOrderItem = await queryRunner.manager.findOne(BlDetailEntity, {
        where: { sono: orderNo, soserlno: seqNo },
        // lock: { mode: 'pessimistic_write' },
      });

      // 3. ดึง Detail ที่เหลือ (หากจำเป็น)
      const foundOrderItems = await queryRunner.manager.find(BlDetailEntity, {
        where: { sono: orderNo },
      });

      if (!foundOrder) {
        throw new NotFoundException(`Update Order ${orderNo} is wrong`);
      }

      if (!foundOrderItem) {
        throw new NotFoundException(`Update Order item ${seqNo} is wrong`);
      }

      if (foundOrderItem.solinetype === 'C') {
        throw new BadRequestException(`Order ${orderNo}/${seqNo} Canceled`);
      }
      const itemBarcode = await queryRunner.manager.findOne(ItemBarcodeEntity, {
        where: { barcode: foundOrderItem.iprod, baractive: 'Y' },
      });

      const itemUnit = await queryRunner.manager.findOne(UnitEntity, {
        where: { iprod: itemBarcode.parcode, untcode: unit_code, unitactive: 'Y' },
      });

      if (!itemUnit) {
        throw new NotFoundException(`Find item unit ${unit_code} is wrong`);
      }

      await this.orderSalesService.checkOrderItemCompleted(orderNo, seqNo);

      const saleQty = sale_qty;
      const lineType = line_type;
      const unitOfConversion = unit_conversion;
      const discount = price_discount;
      const unitCode = unit_code;
      const cstCode = foundOrder.cstcode || '0000';

      if (saleQty) {
        this.orderSalesService.checkLimitQty(orderNo, parseFloat(saleQty));
      }

      const updateParam: Partial<BlDetailEntity> = {
        ...foundOrderItem,
      };

      const foundBarcode = await this.myposConnection.query(
        `SELECT parcode FROM item_barcode WHERE barcode = ? and baractive = 'Y' LIMIT 1`,
        [foundOrderItem.iprod]
      );
      const foundProduct = await this.myposConnection.query(
        `SELECT ipunit3 FROM item WHERE iprod = ? and iactive = 'Y' LIMIT 1`,
        [foundBarcode[0].parcode]
      );

      if (unitCode) {
        updateParam.untcode = unitCode;
        if (line_type === 'W') {
          const wholesale = await this.wholesaleService.findOne(
            foundOrder.sotowhs,
            foundOrderItem.iprod
          );
          let max = 0;
          let price = 0;
          if (Array.isArray(wholesale.data) && wholesale.data.length > 0) {
            wholesale.data.forEach((item) => {
              if (+sale_qty >= item.qty && item.qty >= max) {
                max = item.qty;
                price = item.price;
              }
            });
          }
          updateParam.sopricunit = price.toString();
        } else if (
          cstCode !== '0000' &&
          Number(itemUnit.unitp6) > 0 &&
          Number(itemUnit.unitp6) > Number(itemUnit.unitp3)
        ) {
          updateParam.sopricunit = foundProduct[0]?.ipunit3;
          updateParam.sopricdisc =
            NumberHelper.numberFormat2digit(foundProduct[0]?.ipunit3 - itemUnit.unitp6) || '0.00';
        } else {
          updateParam.sopricunit = foundProduct[0]?.ipunit3;
          updateParam.sopricdisc =
            NumberHelper.numberFormat2digit(foundProduct[0]?.ipunit3 - itemUnit.unitp3) || '0.00';
        }
        // updateParam.socstunit = itemUnit.unitp1.toString();
      }
      updateParam.solinetype = lineType;
      if (!!saleQty) {
        updateParam.soqty = NumberHelper.numberFormat2digit(+saleQty) || '0.00';
      }

      if (!!unitOfConversion) {
        updateParam.untconv = NumberHelper.numberFormat2digit(+unitOfConversion) || '1.00';
      }

      // default
      updateParam.sopricamt =
        NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemTotalPrice(updateParam)) ||
        '0.00';
      updateParam.sodiscamt =
        NumberHelper.numberFormat2digit(
          Math.abs(this.ordersItemsHelper.sumItemTotalDiscount(updateParam))
        ) || '0.00';
      updateParam.solineamt =
        NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemAmount(updateParam)) ||
        '0.00';
      updateParam.qty =
        NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemQty(updateParam)) || '0.00';

      let updateItemsParam: Partial<BlDetailEntity>[] = await this.promotionRetail(
        foundOrder,
        foundOrderItems,
        updateParam,
        updateOrderItemDto,
        queryRunner
      );

      if (updateItemsParam.length === 0) {
        let response = null;

        response = await queryRunner.manager.findOne(BlDetailEntity, {
          sono: orderNo,
          soserlno: foundOrderItem.soserlno,
        });

        await queryRunner.commitTransaction();
        return response;
      }

      updateItemsParam = updateItemsParam.map((item) => {
        // re sum
        const _item = { ...item };
        _item.sopricamt =
          NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemTotalPrice(_item)) ||
          '0.00';
        _item.sodiscamt =
          NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemTotalDiscount(_item)) ||
          '0.00';

        _item.solineamt =
          NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemAmount(_item)) || '0.00';
        _item.qty =
          NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemQty(_item)) || '0.00';
        return _item;
      });

      const sumItemsPrice = this.ordersItemsHelper.sumItemsTotalPrice(
        foundOrderItems,
        updateItemsParam
      );
      const sumItemsDiscount = this.ordersItemsHelper.sumItemsTotalDiscount(
        foundOrderItems,
        updateItemsParam
      );
      const nextTotalAmount = this.ordersItemsHelper.sumItemsNetAmount(
        foundOrderItems,
        updateItemsParam
      );
      const toUpdate: Partial<BlDetailEntity>[] = [...updateItemsParam];

      if (process.env.NODE_ENV !== 'production') {
        this.logger.debug(`To Update`, { toUpdate });
      }

      for (const item of toUpdate) {
        const updated = await queryRunner.manager.update(
          BlDetailEntity,
          { sono: orderNo, soserlno: item?.soserlno },
          item
        );
        if (updated?.raw?.affectedRows < 1) {
          // throw new InternalServerErrorException('something wrong create item detail');
        }
      }

      await this.orderSalesService.updateSumItemsTotalPriceToOrder(
        orderNo,
        sumItemsPrice,
        queryRunner
      );
      await this.orderSalesService.updateSumItemsTotalDiscountToOrder(
        orderNo,
        sumItemsDiscount,
        queryRunner
      );
      // this.logger.log(`Order ${orderNo} new total amount ${newSoLineAmount}`);
      await this.orderSalesService.updateSummaryAmountToOrder(
        orderNo,
        nextTotalAmount,
        queryRunner
      );
      await this.orderSalesService.updateTotalSummaryToOrder(orderNo, queryRunner);

      let response = null;

      if (toUpdate.length < 2) {
        response = await queryRunner.manager.findOne(BlDetailEntity, {
          sono: orderNo,
          soserlno: toUpdate[0].soserlno,
        });
      } else {
        response = await queryRunner.manager.find(BlDetailEntity, {
          sono: orderNo,
          soserlno: In(toUpdate.map((param) => param.soserlno)),
        });
      }
      await queryRunner.commitTransaction();
      return response;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();

      const ERROR_CODE = {
        ER_DUP_ENTRY: new HttpException(`Order ${orderNo} exist`, HttpStatus.CONFLICT),
      };

      throw (
        ERROR_CODE[error?.code || error.status] ??
        new HttpException(
          error?.message || `INTERNAL_SERVER_ERROR`,
          error?.status || HttpStatus.INTERNAL_SERVER_ERROR
        )
      );
    } finally {
      this.logger.log(`Order [${orderNo}] Seq [${seqNo}] --> end process <-- Update order item`);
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
    orderItems: Partial<BlDetailEntity>[],
    newOrderItem: Partial<BlDetailEntity>,
    orderItemDto: CreateSaleOrderItemDto | UpdateOrderItemDto,
    queryRunner?: QueryRunner
  ): Promise<BlDetailEntity[]> {
    /**
          -- "N"= สินค้าที่ขายปกติ
          -- "B"= สินค้าบุฟเฟต์
          -- "D"= สินค้าลดราคา
          -- "E"= สินค้าแลกซื้อ
          -- "S"= สินค้าชุด/จับคู่
          -- "H"= สินค้าราคาสมาชิก

          -- "P"= สินค้าลดพิเศษ
          -- "Z"= สินค้าแจก
          -- "Y"= ลดราคาเปลีี่ยนแปลง
          -- "T"= สินค้าแลกแต้ม
          -- "C"= ยกเลิกสินค้า
    **/
    const { sale_qty, unit_conversion, line_type, items, price_discount } = orderItemDto;
    // const allowedTypes = ['N', 'D', 'E', 'S', 'H'];
    const _newOrderItem = { ...newOrderItem };
    const _newOrderItems = [];
    const warehouseCode = order.sotowhs;
    const barcode = _newOrderItem.iprod;
    const customerCode = order.cstcode;
    const lineType = line_type;

    const price = +_newOrderItem.sopricunit;
    const saleQty = +_newOrderItem.soqty;
    // let priceDiscount = +_newOrderItem.sopricdisc;

    const promotionItemLineDiscountLineTypes = ['B', 'M', 'P', 'X', 'Y', 'O'];
    if (promotionItemLineDiscountLineTypes.includes(line_type)) {
      this.logger.log(`Product Item Line Discount ${barcode}`);

      _newOrderItem.solinetype = line_type;
      _newOrderItem.sopricdisc = NumberHelper.numberFormat2digit(+price_discount) || '0.00';
      _newOrderItems.push(_newOrderItem);
      return _newOrderItems;
    }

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

    if (lineType === 'C') {
      this.logger.log(`Item Cancel ${barcode}`);
      _newOrderItem.solinetype = 'C';
      _newOrderItem.bldstatus = 'C';
      _newOrderItem.socanceltime = DateHelper.getTime();
      _newOrderItem.soqty = '0.00';

      // to update
      const oldOrderItem = orderItems.find((i) => i.soserlno === _newOrderItem.soserlno);
      if (oldOrderItem && oldOrderItem.solinetype === 'S') {
        const _newOrderItems = await this.cancelPromotionItemSet(
          order,
          orderItems,
          newOrderItem,
          orderItemDto,
          queryRunner
        );
        return _newOrderItems;
      }

      if (
        oldOrderItem &&
        oldOrderItem.solinetype === 'Z' &&
        parseFloat(oldOrderItem.sopricunit) === 0
      ) {
        return [];
      }

      if (oldOrderItem && oldOrderItem.solinetype === 'Z') {
        const itemFrees = await this.promotionsItemFreeService.getItemsBySaleSku(
          barcode,
          warehouseCode
        );
        const _newOrderItems = await this.ordersItemsFreeService.cancelItem(
          order,
          orderItems,
          newOrderItem,
          orderItemDto,
          itemFrees,
          queryRunner
        );

        return _newOrderItems;
      }
    }

    // "F"= สินค้าฟรี
    if (lineType === 'F') {
      this.logger.log(`Product Free ${barcode}`);
      _newOrderItem.solinetype = 'F';
      _newOrderItem.sopricdisc = NumberHelper.numberFormat2digit(price) || '0.00';
    }

    // "D"= สินค้าลดราคา
    if (lineType === 'D') {
      this.logger.log(`Product Discount ${barcode}`);
      const _discount = await this.promotionsItemStepDiscountService.getDiscountFromPromotionTypeD(
        barcode,
        price,
        warehouseCode,
        saleQty,
        queryRunner
      );
      _newOrderItem.solinetype = 'D';
      // _newOrderItem.sopricunit = NumberHelper.numberFormat2digit(_price);
      _newOrderItem.sopricdisc = NumberHelper.numberFormat2digit(_discount) || '0.00';
    }

    if (lineType === 'E') {
      this.logger.log(`Product Exchange ${barcode}`);
      // const exchange = await this.promotionsItemExchangeService.getAllItemExchanges(
      //   warehouseCode,
      //   barcode
      // );
      // if (!exchange || exchange.length === 0)
      //   throw new NotFoundException(`Product [${barcode}] promotion exchange not found`);

      // const _price = exchange[0].iepricunit;

      const _discount = await this.promotionsItemExchangeService.getDiscountFromPromotionTypeE(
        warehouseCode,
        barcode,
        price
      );
      _newOrderItem.solinetype = 'E';
      _newOrderItem.sopricdisc = NumberHelper.numberFormat2digit(_discount) || '0.00';
      // _newOrderItem.sopricunit = NumberHelper.numberFormat2digit(_price) || '0.00';
      // _newOrderItem.solineamt = NumberHelper.numberFormat2digit(this.sumItemAmount(_newOrderItem));
    }

    // "S"= สินค้าชุด/จับคู่
    if (lineType === 'S') {
      this.logger.log(`Product Set ${barcode}`);
      const oldOrderItem = orderItems.find((i) => i.soserlno === _newOrderItem.soserlno);
      // to update
      if (oldOrderItem && oldOrderItem.solinetype === 'S') {
        const _newOrderItems = await this.updatePromotionItemSet(
          order,
          orderItems,
          newOrderItem,
          orderItemDto,
          queryRunner
        );
        return _newOrderItems;
      }

      // to create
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
          // FIXME: seq no skip 1 no
          const nextSeqNo = NumberHelper.numberFormatPrefix000(lastSeqNo + nextIndex);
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
      const oldOrderItem = orderItems.find((i) => i.soserlno === _newOrderItem.soserlno);

      const itemFrees = await this.promotionsItemFreeService.getItemsBySaleSku(
        barcode,
        warehouseCode
      );

      // to update
      if (oldOrderItem && oldOrderItem.solinetype === 'Z') {
        const _newOrderItems = await this.ordersItemsFreeService.updateItem(
          order,
          orderItems,
          newOrderItem,
          orderItemDto,
          itemFrees,
          queryRunner
        );
        const lastOrderItems = await this.ordersItemsFreeService.newSequencesOtherItems(
          order,
          orderItems,
          newOrderItem,
          itemFrees,
          queryRunner
        );

        const newSequenceItems = await this.ordersItemsFreeService.newSequencesWithItems(
          order,
          lastOrderItems,
          _newOrderItems,
          queryRunner
        );
        return newSequenceItems;
      }

      if (oldOrderItem && oldOrderItem.solinetype === 'N') {
        const _newOrderItems = await this.ordersItemsFreeService.updateItem(
          order,
          orderItems,
          newOrderItem,
          orderItemDto,
          itemFrees,
          queryRunner
        );
        const lastOrderItems = await this.ordersItemsFreeService.newSequencesOtherItems(
          order,
          orderItems,
          newOrderItem,
          itemFrees,
          queryRunner
        );

        const newSequenceItems = await this.ordersItemsFreeService.newSequencesWithItems(
          order,
          lastOrderItems,
          _newOrderItems,
          queryRunner
        );
        return newSequenceItems;
      }

      if (
        oldOrderItem &&
        oldOrderItem.solinetype === 'Z' &&
        parseFloat(oldOrderItem.sopricunit) === 0
      ) {
        return [];
      }

      // to create
      if (itemFrees.length > 0) {
        const _newOrderItems = await this.ordersItemsFreeService.createItems(
          order,
          orderItems,
          _newOrderItem,
          orderItemDto,
          itemFrees,
          queryRunner
        );

        return _newOrderItems;
      }

      this.logger.warn(`Promotion free with product ${barcode} not found`);
    }
    if (lineType === 'T') {
      this.logger.log(`Product Burnpoint ${barcode}`);
      // const oldOrderItem = orderItems.find((i) => i.soserlno === _newOrderItem.soserlno);
      const discountPriice = orderItemDto.price_discount || '0.00';
      _newOrderItem.solinetype = 'T';
      _newOrderItem.sopricdisc = NumberHelper.numberFormat2digit(+discountPriice) || '0.00';
      _newOrderItem.sodiscamt =
        NumberHelper.numberFormat2digit(Math.abs(+discountPriice * +saleQty)) || '0.00';
    }
    console.log('_newOrderItem');
    console.log(_newOrderItem);
    _newOrderItems.push(_newOrderItem);
    return _newOrderItems;
  }

  async reduceCreditOfPromotion(
    lineType: string,
    warehouseCode: string,
    discount: string,
    queryRunner?: QueryRunner
  ) {
    const promotionAllowedLineTypes = ['B', 'M', 'P', 'X', 'Y'];
    const isLinePromotion = promotionAllowedLineTypes.includes(lineType) && warehouseCode;

    if (isLinePromotion) {
      // this.logger.log(`Item  ${foundOrderItem.iprod}/${seqNo} discount promotion`);
      // this.logger.log(`rebalance credit promotion limit`);
      if (discount) {
        await this.orderSalesService.rebalanceCreditPromation(
          warehouseCode,
          lineType,
          discount,
          queryRunner
        );
      }
    }
  }

  async cancelPromotionItemSet(
    order: Partial<BlHeaderEntity>,
    orderItems: Partial<BlDetailEntity>[],
    newOrderItem: Partial<BlDetailEntity>,
    orderItemDto: CreateSaleOrderItemDto | UpdateOrderItemDto,
    queryRunner?: QueryRunner
  ) {
    const warehouseCode = order.sotowhs;
    const barcode = newOrderItem.iprod;

    const _newOrderItem = { ...newOrderItem };
    const _newOrderItems = [];

    const foundSets = await this.promotionsItemSetService.getAllSet(warehouseCode, barcode);
    if (foundSets.length > 0) {
      const sets = await this.promotionsItemSetService.getAllSetBySetId(
        warehouseCode,
        foundSets[0].setid
      );

      let setIndex = 0;
      sets.forEach((s, _index) => {
        if (s.setprod === _newOrderItem.iprod) {
          setIndex = _index;
        }
      });

      const startOffset = -setIndex;
      this.logger.debug(`Start Point ${startOffset}`);
      const startSeqNo = _newOrderItem.soserlno;
      this.logger.debug(`Start Seq No ${startSeqNo}`);
      const indexSeqNo = parseInt(_newOrderItem.soserlno);
      this.logger.debug(`Index Seq No ${indexSeqNo}`);

      const seqNos = [];
      for (let i = startOffset; i < sets.length + startOffset; i++) {
        const nextSeqNo = NumberHelper.numberFormatPrefix000(indexSeqNo + i);
        this.logger.debug(`Next Seq ${nextSeqNo}`);
        seqNos.push(nextSeqNo);
      }

      orderItems
        .filter((i) => seqNos.includes(i.soserlno))
        .forEach((item) => {
          const params: Partial<BlDetailEntity> = {
            ...item,
            solinetype: 'C',
            bldstatus: 'C',
            socanceltime: DateHelper.getTime(),
            soqty: '0.00',
          };

          _newOrderItems.push(params);
        });
    }

    this.logger.debug(`Cancel`, { newOrderItems: _newOrderItems });

    return _newOrderItems;
  }

  async updatePromotionItemSet(
    order: Partial<BlHeaderEntity>,
    orderItems: Partial<BlDetailEntity>[],
    newOrderItem: Partial<BlDetailEntity>,
    orderItemDto: CreateSaleOrderItemDto | UpdateOrderItemDto,
    queryRunner?: QueryRunner
  ) {
    const warehouseCode = order.sotowhs;
    const barcode = newOrderItem.iprod;

    const _newOrderItem = { ...newOrderItem };
    const _newOrderItems = [];

    const foundSets = await this.promotionsItemSetService.getAllSet(warehouseCode, barcode);
    if (foundSets.length > 0) {
      const sets = await this.promotionsItemSetService.getAllSetBySetId(
        warehouseCode,
        foundSets[0].setid
      );

      let setIndex = 0;
      sets.forEach((s, _index) => {
        if (s.setprod === _newOrderItem.iprod) {
          setIndex = _index;
        }
      });

      const startOffset = -setIndex;
      this.logger.debug(`Start Point ${startOffset}`);
      const startSeqNo = _newOrderItem.soserlno;
      this.logger.debug(`Start Seq No ${startSeqNo}`);
      const indexSeqNo = parseInt(_newOrderItem.soserlno);
      this.logger.debug(`Index Seq No ${indexSeqNo}`);

      const seqNos = [];
      for (let i = startOffset; i < sets.length + startOffset; i++) {
        const nextSeqNo = NumberHelper.numberFormatPrefix000(indexSeqNo + i);
        this.logger.debug(`Next Seq ${nextSeqNo}`);
        seqNos.push(nextSeqNo);
      }

      orderItems
        .filter((i) => seqNos.includes(i.soserlno))
        .forEach((item) => {
          // qty from set
          const set = sets.find((s) => s.setprod === item.iprod);
          const saleQty = +orderItemDto.sale_qty * +set.setqty;

          const params: Partial<BlDetailEntity> = {
            ...item,
            soqty: NumberHelper.numberFormat2digit(saleQty),
          };

          _newOrderItems.push(params);
        });
    }

    return _newOrderItems;
  }

  async newSequencesOtherItems(
    order: Partial<BlHeaderEntity>,
    orderItems: BlDetailEntity[],
    currentOrderItem: BlDetailEntity
  ) {
    await this.orderItemRepository.removeItems(order.sono);
    let nextSeqNo = 1;
    const newSequenceItems: BlDetailEntity[] = [];
    for (const item of orderItems) {
      if (item.soserlno !== currentOrderItem.soserlno) {
        const newSequenceItem = {
          ...item,
          soserlno: NumberHelper.numberFormatPrefix000(nextSeqNo),
        };
        newSequenceItems.push(newSequenceItem);
        nextSeqNo += 1;
      }
    }

    await this.orderItemRepository.saveItems(newSequenceItems);

    // newSequenceItems.push(currentOrderItem);
    return newSequenceItems;
  }
}
