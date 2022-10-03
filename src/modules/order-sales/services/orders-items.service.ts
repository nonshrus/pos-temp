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
import { CreateSaleOrderItemDto, UpdateOrderItemDto } from '../dto';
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
    this.logger.log(
      `Order [${orderNo}] --> start process <-- add new order item ${JSON.stringify(
        createSaleOrderItemDto
      )}`
    );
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
        solinetype: 'N',
      };

      this.logger.debug(`After set default`, paramsNewItem);
      // default
      paramsNewItem.solineamt = NumberHelper.numberFormat2digit(this.sumItemAmount(paramsNewItem));
      paramsNewItem.qty = NumberHelper.numberFormat2digit(this.sumItemQty(paramsNewItem));

      this.logger.debug(`Before check Promotion`, paramsNewItem);

      const paramsNewItems = await this.promotionRetail(
        foundOrder,
        orderSaleDetails,
        paramsNewItem,
        createSaleOrderItemDto,
        queryRunner
      );

      paramsNewItems.forEach((item) => {
        // re sum
        item.solineamt = NumberHelper.numberFormat2digit(this.sumItemAmount(item)) || '0.00';
        item.qty = NumberHelper.numberFormat2digit(this.sumItemQty(item)) || '0.00';
        item.soinserttime = DateHelper.getTime();
      });

      this.logger.debug(`After check Promotion`, { ...paramsNewItems });

      const newSoLineAmount = paramsNewItems.reduce((sum, line) => {
        return sum + parseFloat(line.solineamt);
      }, 0.0);

      const lastTotalAmount = orderSaleDetails.reduce(
        (sum, d) => parseFloat(d.solineamt) + sum,
        0.0
      );
      this.logger.debug(`newSoLineAmount ${newSoLineAmount} lastTotalAmount ${lastTotalAmount}`);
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
      this.logger.log(`Order [${orderNo}] --> end process <-- add new order item`);
      await queryRunner.release();
    }
  }

  async updateOrderItem(orderNo: string, seqNo: string, updateOrderItemDto: UpdateOrderItemDto) {
    this.logger.log(
      `Order [${orderNo}] Seq [${seqNo}] --> start process <-- Update order item ${JSON.stringify(
        updateOrderItemDto
      )}`
    );

    const { sale_qty, line_type, unit_conversion, price_discount } = updateOrderItemDto;

    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [foundOrder, foundOrderItem, foundOrderItems] = await Promise.all([
        queryRunner.manager.findOne(BlHeaderEntity, {
          where: { sono: orderNo },
        }),
        queryRunner.manager.findOne(BlDetailEntity, {
          where: { sono: orderNo, soserlno: seqNo },
        }),
        queryRunner.manager.find(BlDetailEntity, {
          where: { sono: orderNo },
        }),
      ]);

      if (!foundOrder) {
        throw new NotFoundException(`Update Order ${orderNo} is wrong`);
      }

      if (!foundOrderItem) {
        throw new NotFoundException(`Update Order item ${seqNo} is wrong`);
      }

      await this.orderSalesService.checkOrderItemCompleted(orderNo, seqNo);

      const saleQty = sale_qty;
      const lineType = line_type;
      const unitOfConversion = unit_conversion;
      const discount = price_discount;

      if (saleQty) {
        this.orderSalesService.checkLimitQty(orderNo, parseFloat(saleQty));
      }

      const updateParam: Partial<BlDetailEntity> = {
        ...foundOrderItem,
        // solinetype: lineType,
        soqty: NumberHelper.numberFormat2digit(+saleQty ?? +foundOrderItem.soqty) || '0.00',
        untconv:
          NumberHelper.numberFormat2digit(+unitOfConversion ?? +foundOrderItem.untconv) || '1.00',
      };

      if (process.env.NODE_ENV !== 'production') {
        this.logger.debug(`After set default`, updateParam);
      }
      // default
      updateParam.solineamt =
        NumberHelper.numberFormat2digit(this.sumItemAmount(updateParam)) || '0.00';
      updateParam.qty = NumberHelper.numberFormat2digit(this.sumItemQty(updateParam)) || '0.00';

      if (process.env.NODE_ENV !== 'production') {
        this.logger.debug(`Before check Promotion`, updateParam);
      }
      const updateItemsParam: Partial<BlDetailEntity>[] = await this.promotionRetail(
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

      updateItemsParam.forEach((item) => {
        // re sum
        item.solineamt = NumberHelper.numberFormat2digit(this.sumItemAmount(item)) || '0.00';
        item.qty = NumberHelper.numberFormat2digit(this.sumItemQty(item)) || '0.00';
        if (process.env.NODE_ENV !== 'production') {
          this.logger.debug(`After check Promotion`, item);
        }
      });

      const newSoLineAmount = updateItemsParam.reduce((sum, line) => {
        return sum + parseFloat(line.solineamt);
      }, 0.0);

      const lastTotalAmount = foundOrderItems.reduce(
        (sum, d) => parseFloat(d.solineamt) + sum,
        0.0
      );

      const seqNosToUpdate = updateItemsParam.map((newItem) => newItem.soserlno);
      const oldAmountOfItem = foundOrderItems
        .filter((oldItem) => seqNosToUpdate.includes(oldItem?.soserlno))
        .reduce((sum, d) => parseFloat(d.solineamt) + sum, 0.0);
      const oldTotalAmount = lastTotalAmount - oldAmountOfItem;

      this.logger.log(
        `After sum new total new: ${newSoLineAmount} last: ${newSoLineAmount} old: ${oldTotalAmount}`
      );

      const nextTotalAmount = oldTotalAmount + newSoLineAmount;
      const toUpdate: Partial<BlDetailEntity>[] = [...updateItemsParam];

      if (process.env.NODE_ENV !== 'production') {
        this.logger.debug(`To Update`, { toUpdate });
      }

      await Promise.all(
        toUpdate.map(async (item: BlDetailEntity) => {
          const updated = await queryRunner.manager.update(
            BlDetailEntity,
            { sono: orderNo, soserlno: item?.soserlno },
            item
          );
          if (updated?.raw?.affectedRows < 1) {
            // throw new InternalServerErrorException('something wrong create item detail');
          }
        })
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

          -- "C"= ยกเลิกสินค้า
    **/
    const { sale_qty, unit_conversion, line_type } = orderItemDto;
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
        const _newOrderItems = await this.cancelPromotionItemFree(
          order,
          orderItems,
          newOrderItem,
          orderItemDto,
          queryRunner
        );
        return _newOrderItems;
      }
    }

    // "D"= สินค้าลดราคา
    if (lineType === 'D') {
      this.logger.log(`Product Discount ${barcode}`);
      const _price = await this.promotionsItemStepDiscountService.getPricePromotionTypeD(
        barcode,
        price,
        warehouseCode,
        saleQty,
        queryRunner
      );
      _newOrderItem.solinetype = 'D';
      _newOrderItem.sopricunit = NumberHelper.numberFormat2digit(_price);
    }

    if (lineType === 'E') {
      this.logger.log(`Product Exchange ${barcode}`);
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
      // to update
      if (oldOrderItem && oldOrderItem.solinetype === 'Z') {
        const _newOrderItems = await this.updatePromotionItemFree(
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

      // to create
      const itemFrees = await this.promotionsItemFreeService.getItemsBySaleSku(
        barcode,
        warehouseCode
      );

      if (itemFrees.length > 0) {
        console.table(itemFrees);

        const quota = Math.floor(+orderItemDto.sale_qty / +itemFrees[0].sale_qty);
        this.logger.debug(`quota ${quota}`);
        if (quota === 0) {
          _newOrderItems.push(_newOrderItem);
          return _newOrderItems;
        }

        const lastSeqNo = +_newOrderItem.soserlno;

        const freeBarcodes = itemFrees.map((item) => item.free_sku);

        const productsFound = await this.productsService.getProductWithListBarcodeOnlyActive(
          freeBarcodes,
          queryRunner
        );

        const params: Partial<BlDetailEntity> = {
          ..._newOrderItem,
          iprod: barcode,
          solinetype: 'Z',
        };

        _newOrderItems.push(params);

        itemFrees.forEach((item, nextIndex) => {
          const product = productsFound.find((p) => p.barcode === item.free_sku);
          if (!product) throw new NotFoundException(`Product ${item.free_sku} not found`);
          const nextSeqNo = NumberHelper.numberFormatPrefix000(lastSeqNo + 1 + nextIndex);

          const barcode = product.barcode;

          const cost = product.iacst;

          const freeQty = quota * +item.free_qty;

          const unitOfMeasure = product.untcode;

          const params: Partial<BlDetailEntity> = {
            ..._newOrderItem,
            iprod: barcode,
            solinetype: 'Z',
            soserlno: nextSeqNo,
            sopricunit: '0.00',
            socstunit: NumberHelper.numberFormat2digit(parseFloat(cost)) || '0.00',
            untcode: unitOfMeasure,
            // untconv: NumberHelper.numberFormat2digit(unitOfConvention),
            soqty: NumberHelper.numberFormat2digit(freeQty) || '0.00',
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

  async reduceCreditOfPromotion(
    lineType: string,
    warehouseCode: string,
    discount: string,
    queryRunner?: QueryRunner
  ) {
    const promotionAllowedLineTypes = ['B', 'M', 'P', 'X'];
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
        const nextSeqNo = NumberHelper.numberFormatPrefix000(indexSeqNo + 1 + i);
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

  async updatePromotionItemFree(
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

    const itemFrees = await this.promotionsItemFreeService.getItemsBySaleSku(
      barcode,
      warehouseCode
    );

    if (itemFrees.length > 0) {
      // const oldOrderItem = orderItems.find((i) => i.soserlno === _newOrderItem.soserlno);
      const params: Partial<BlDetailEntity> = {
        ..._newOrderItem,
        iprod: barcode,
      };

      _newOrderItems.push(params);

      let setIndex = 0;
      itemFrees.forEach((s, _index) => {
        // if (s.free_sku === _newOrderItem.iprod) {
        setIndex = _index;
        // }
      });

      // const newSets: string[] = [];
      // newSets.push(itemFrees[0].sale_sku);
      // itemFrees.forEach((i) => newSets.push(i.free_sku));

      // let setIndex = 0;
      // newSets.forEach((s, _index) => {
      //   if (s === _newOrderItem.iprod) {
      //     setIndex = _index;
      //   }
      // });

      const startOffset = -setIndex;
      this.logger.debug(`Start Point ${startOffset}`);
      const startSeqNo = _newOrderItem.soserlno;
      this.logger.debug(`Start Seq No ${startSeqNo}`);
      const indexSeqNo = parseInt(_newOrderItem.soserlno);
      this.logger.debug(`Index Seq No ${indexSeqNo}`);

      const seqNos = [];
      for (let i = startOffset; i < itemFrees.length + startOffset; i++) {
        const nextSeqNo = NumberHelper.numberFormatPrefix000(indexSeqNo + i);
        this.logger.debug(`Next Seq ${nextSeqNo}`);
        seqNos.push(nextSeqNo);
      }

      const hasItemFree = orderItems.filter(
        (i) => seqNos.includes(i.soserlno) && +i.sopricunit === 0 && i.solinetype === 'Z'
      ).length;
      const quota = Math.floor(+orderItemDto.sale_qty / +itemFrees[0].sale_qty);
      this.logger.debug(` hasItemFree ${hasItemFree} quota ${quota}`);
      // reset
      if (quota === 0) {
        const _newOrderItems = await this.cancelPromotionItemFree(
          order,
          orderItems,
          newOrderItem,
          orderItemDto,
          queryRunner
        );

        const lastSeqNo = orderItems[orderItems.length - 1];
        const nextSeqNo = NumberHelper.numberFormatPrefix000(+lastSeqNo.soserlno + 1);
        const params: Partial<BlDetailEntity> = {
          ..._newOrderItem,
          iprod: barcode,
          soserlno: nextSeqNo,
          solinetype: 'N',
        };

        const toCreate = [];

        toCreate.push(params);
        toCreate.forEach((item) => {
          // re sum
          item.solineamt = NumberHelper.numberFormat2digit(this.sumItemAmount(item));
          item.qty = NumberHelper.numberFormat2digit(this.sumItemQty(item));
          item.soinserttime = DateHelper.getTime();
        });

        const toInsert: Partial<BlDetailEntity>[] = [...toCreate];

        await queryRunner.manager.insert(BlDetailEntity, toInsert);

        const response = await queryRunner.manager.find(BlDetailEntity, {
          sono: order.sono,
          soserlno: In(toInsert.map((i) => i.soserlno)),
        });

        response.forEach((r) => _newOrderItems.push(r));

        return _newOrderItems;
      }

      // create
      if (!hasItemFree) {
        const lastSeqNo = +_newOrderItem.soserlno;

        const freeBarcodes = itemFrees.map((item) => item.free_sku);

        const productsFound = await this.productsService.getProductWithListBarcodeOnlyActive(
          freeBarcodes,
          queryRunner
        );

        const toCreate = [];
        itemFrees.forEach((item, nextIndex) => {
          const product = productsFound.find((p) => p.barcode === item.free_sku);
          if (!product) throw new NotFoundException(`Product ${item.free_sku} not found`);
          const nextSeqNo = NumberHelper.numberFormatPrefix000(lastSeqNo + 1 + nextIndex);

          const barcode = product.barcode;

          const cost = product.iacst;

          const freeQty = quota * +item.free_qty;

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
            soqty: NumberHelper.numberFormat2digit(freeQty),
          };

          toCreate.push(params);
        });

        toCreate.forEach((item) => {
          // re sum
          item.solineamt = NumberHelper.numberFormat2digit(this.sumItemAmount(item));
          item.qty = NumberHelper.numberFormat2digit(this.sumItemQty(item));
          item.soinserttime = DateHelper.getTime();
        });

        const toInsert: Partial<BlDetailEntity>[] = [...toCreate];

        await queryRunner.manager.insert(BlDetailEntity, toInsert);

        const response = await queryRunner.manager.find(BlDetailEntity, {
          sono: order.sono,
          soserlno: In(toInsert.map((i) => i.soserlno)),
        });

        response.forEach((r) => _newOrderItems.push(r));

        return _newOrderItems;
      }

      // update
      orderItems
        .filter((i) => seqNos.includes(i.soserlno))
        .forEach((item) => {
          // qty from item free
          const itemFree = itemFrees.find((f) => f.free_sku === item.iprod);
          const freeQty = quota * +itemFree.free_qty;
          const params: Partial<BlDetailEntity> = {
            ...item,
            soqty: NumberHelper.numberFormat2digit(freeQty) || '0.00',
          };

          _newOrderItems.push(params);
        });
    }

    return _newOrderItems;
  }

  async cancelPromotionItemFree(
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

    const itemFrees = await this.promotionsItemFreeService.getItemsBySaleSku(
      barcode,
      warehouseCode
    );

    if (itemFrees.length > 0) {
      // const oldOrderItem = orderItems.find((i) => i.soserlno === _newOrderItem.soserlno);
      // const params: Partial<BlDetailEntity> = {
      //   ...oldOrderItem,
      //   iprod: barcode,
      // };

      // _newOrderItems.push(params);
      // const newSets: string[] = [];
      // newSets.push(itemFrees[0].sale_sku);
      // itemFrees.forEach((i) => newSets.push(i.free_sku));

      // let setIndex = 0;
      // newSets.forEach((s, _index) => {
      //   if (s === _newOrderItem.iprod) {
      //     setIndex = _index;
      //   }
      // });

      let setIndex = 0;
      itemFrees.forEach((s, _index) => {
        // if (s.free_sku === _newOrderItem.iprod) {
        setIndex = _index;
        // }
      });

      const startOffset = -setIndex;
      this.logger.debug(`Start Point ${startOffset}`);
      const startSeqNo = _newOrderItem.soserlno;
      this.logger.debug(`Start Seq No ${startSeqNo}`);
      const indexSeqNo = parseInt(_newOrderItem.soserlno);
      this.logger.debug(`Index Seq No ${indexSeqNo}`);

      const seqNos = [];
      seqNos.push(startSeqNo);
      for (let i = startOffset; i < itemFrees.length + startOffset; i++) {
        const nextSeqNo = NumberHelper.numberFormatPrefix000(indexSeqNo + 1 + i);
        this.logger.debug(`Next Seq ${nextSeqNo}`);
        seqNos.push(nextSeqNo);
      }

      const hasItemFree = orderItems.filter(
        (i) => seqNos.includes(i.soserlno) && +i.sopricunit === 0 && i.solinetype === 'Z'
      ).length;
      this.logger.debug(` hasItemFree ${hasItemFree}`);
      const quota = Math.floor(+orderItemDto.sale_qty / +itemFrees[0].sale_qty);

      // create
      // if (!hasItemFree) {
      //   const lastSeqNo = +_newOrderItem.soserlno;

      //   const freeBarcodes = itemFrees.map((item) => item.free_sku);

      //   const productsFound = await this.productsService.getProductWithListBarcodeOnlyActive(
      //     freeBarcodes,
      //     queryRunner
      //   );

      //   const toCreate = [];
      //   itemFrees.forEach((item, nextIndex) => {
      //     const product = productsFound.find((p) => p.barcode === item.free_sku);
      //     if (!product) throw new NotFoundException(`Product ${item.free_sku} not found`);
      //     const nextSeqNo = NumberHelper.numberFormatPrefix000(lastSeqNo + 1 + nextIndex);

      //     const barcode = product.barcode;

      //     const cost = product.iacst;

      //     const freeQty = quota * +item.free_qty;

      //     const price = 0; // price = 0

      //     const unitOfMeasure = product.untcode;

      //     const params: Partial<BlDetailEntity> = {
      //       ..._newOrderItem,
      //       iprod: barcode,
      //       solinetype: 'Z',
      //       soserlno: nextSeqNo,
      //       sopricunit: NumberHelper.numberFormat2digit(price),
      //       socstunit: NumberHelper.numberFormat2digit(parseFloat(cost)),
      //       untcode: unitOfMeasure,
      //       // untconv: NumberHelper.numberFormat2digit(unitOfConvention),
      //       soqty: NumberHelper.numberFormat2digit(freeQty),
      //     };

      //     toCreate.push(params);
      //   });

      //   toCreate.forEach((item) => {
      //     // re sum
      //     item.solineamt = NumberHelper.numberFormat2digit(this.sumItemAmount(item));
      //     item.qty = NumberHelper.numberFormat2digit(this.sumItemQty(item));
      //     item.soinserttime = DateHelper.getTime();
      //   });

      //   const toInsert: Partial<BlDetailEntity>[] = [...toCreate];

      //   await queryRunner.manager.insert(BlDetailEntity, toInsert);

      //   const response = await queryRunner.manager.findOne(BlDetailEntity, {
      //     sono: order.sono,
      //     soserlno: In(toInsert.map((i) => i.soserlno)),
      //   });
      //   _newOrderItems.push(response);
      //   return _newOrderItems;
      // }

      // if (quota === 0) {
      //   _newOrderItems.push(_newOrderItem);
      //   return _newOrderItems;
      // }

      // update
      orderItems
        .filter((i) => seqNos.includes(i.soserlno))
        .forEach((item) => {
          // qty from item free
          // const itemFree = itemFrees.find((f) => f.free_sku === item.iprod);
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
