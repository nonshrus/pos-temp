import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { BlDetailEntity } from '../../../modules/bills/entities/bl-detail.entity';
import { BlHeaderEntity } from '../../../modules/bills/entities/bl-header.entity';
import { ItemFreebiesEntity } from '../../../modules/items/entities/item-freebies.entity';
import { In, QueryRunner } from 'typeorm';
import { CreateSaleOrderItemDto, UpdateOrderItemDto } from '../dto';
import { ProductsService } from '../../../modules/products/products.service';
import { NumberHelper } from '../../../helpers/number.helper';
import { DateHelper } from '../../../helpers/date.helper';
import { OrderItemRepository } from '../repositories/order-item.repository';

@Injectable()
export class OrdersItemsFreeService {
  private readonly logger = new Logger(OrdersItemsFreeService.name);

  constructor(
    private readonly productsService: ProductsService,
    private readonly orderItemRepository: OrderItemRepository
  ) {}

  async createItems(
    order: Partial<BlHeaderEntity>,
    orderItems: Partial<BlDetailEntity>[],
    newOrderItem: Partial<BlDetailEntity>,
    orderItemDto: CreateSaleOrderItemDto | UpdateOrderItemDto,
    itemFrees: Partial<ItemFreebiesEntity>[],
    queryRunner?: QueryRunner
  ) {
    const { barcode, items } = orderItemDto;
    const _newOrderItem = { ...newOrderItem };
    const _newOrderItems = [];

    const quota = this.findQuataForItemFree(+orderItemDto.sale_qty, +itemFrees[0].sale_qty);

    if (quota === 0) {
      _newOrderItems.push({ ..._newOrderItem, solinetype: 'N' });
      return _newOrderItems;
    }

    const lastSeqNo = +_newOrderItem.soserlno;

    const freeBarcodes = itemFrees.map((item) => item.free_sku);

    if (!items || items?.length === 0) {
      const params: Partial<BlDetailEntity> = {
        ..._newOrderItem,
      };

      _newOrderItems.push(params);
      return _newOrderItems;
    }

    if (items?.length > 0) {
      const params: Partial<BlDetailEntity> = {
        ..._newOrderItem,
        iprod: barcode || _newOrderItem.iprod,
        solinetype: 'Z',
      };

      if (!params.iprod) {
        throw new TypeError('Not have Barcode information');
      }

      _newOrderItems.push(params);

      const productsFromDB = await this.productsService.getProductWithListBarcodeOnlyActive(
        freeBarcodes,
        queryRunner
      );

      items.forEach((b, nextIndex) => {
        const product = productsFromDB.find((p) => p.barcode === b);
        const itemFreesFromDb = itemFrees.find((p) => p.free_sku === b);
        if (!product) throw new NotFoundException(`Product ${b} not found`);
        if (!itemFreesFromDb) throw new NotFoundException(`Item free ${b} not found`);

        const nextSeqNo = NumberHelper.numberFormatPrefix000(lastSeqNo + 1 + nextIndex);
        const barcode = product.barcode;

        const cost = product.iacst;
        const price = product.ipunit3;
        const discount = product.ipunit3;

        const freeQty = quota * +itemFreesFromDb.free_qty;

        const unitOfMeasure = product.untcode;

        const params: Partial<BlDetailEntity> = {
          ..._newOrderItem,
          iprod: barcode,
          solinetype: 'Z',
          soserlno: nextSeqNo,
          sopricunit: NumberHelper.numberFormat2digit(parseFloat(price)) || '0.00',
          sopricdisc: NumberHelper.numberFormat2digit(parseFloat(discount)) || '0.00',
          socstunit: NumberHelper.numberFormat2digit(parseFloat(cost)) || '0.00',
          untcode: unitOfMeasure,
          soqty: NumberHelper.numberFormat2digit(freeQty) || '0.00',
        };

        _newOrderItems.push(params);
      });
    }

    return _newOrderItems;
  }

  async updateItem(
    order: Partial<BlHeaderEntity>,
    orderItems: Partial<BlDetailEntity>[],
    newOrderItem: Partial<BlDetailEntity>,
    orderItemDto: CreateSaleOrderItemDto | UpdateOrderItemDto,
    itemFrees: Partial<ItemFreebiesEntity>[],
    queryRunner?: QueryRunner
  ) {
    const warehouseCode = order.sotowhs;
    const barcode = newOrderItem.iprod;

    // const lastSeqNo = +orderItems[orderItems.length]?.soserlno || 0;
    // const nextSeqNo = NumberHelper.numberFormatPrefix000(lastSeqNo + 1);

    const _newOrderItem: Partial<BlDetailEntity> = { ...newOrderItem };
    const _newOrderItems = [];

    if (itemFrees.length > 0) {
      const params: Partial<BlDetailEntity> = {
        ..._newOrderItem,
        iprod: barcode,
      };

      _newOrderItems.push(params);

      const itemsToCreate = await this.createItems(
        order,
        orderItems,
        newOrderItem,
        orderItemDto,
        itemFrees,
        queryRunner
      );

      return itemsToCreate;
    }

    return _newOrderItems;
  }

  async cancelItem(
    order: Partial<BlHeaderEntity>,
    orderItems: Partial<BlDetailEntity>[],
    newOrderItem: Partial<BlDetailEntity>,
    orderItemDto: CreateSaleOrderItemDto | UpdateOrderItemDto,
    itemFrees: Partial<ItemFreebiesEntity>[],
    queryRunner?: QueryRunner
  ) {
    const _newOrderItem = { ...newOrderItem };
    const _newOrderItems = [];

    if (itemFrees.length > 0) {
      const seqNos = this.findSequenceV2(itemFrees, orderItems, _newOrderItem.soserlno);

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

  //! Deplicate findSequence Replace with findSequenceV2
  findSequence(itemFrees: any[], startSequenceNo: string) {
    if (itemFrees.length === 0) {
      return [];
    }
    // const oldOrderItem = orderItems.find((i) => i.soserlno === _newOrderItem.soserlno);

    let setIndex = 0;
    itemFrees.forEach((s, _index) => {
      // if (s.free_sku === _newOrderItem.iprod) {
      setIndex = _index;
      // }
    });

    const startOffset = -setIndex;
    this.logger.debug(`Start Point ${startOffset}`);
    const startSeqNo = startSequenceNo;
    this.logger.debug(`Start Seq No ${startSeqNo}`);
    const indexSeqNo = parseInt(startSequenceNo);
    this.logger.debug(`Index Seq No ${indexSeqNo}`);

    const seqNos = [];
    for (let i = startOffset; i < itemFrees.length + startOffset; i++) {
      const nextSeqNo = NumberHelper.numberFormatPrefix000(indexSeqNo + i + 1);
      this.logger.debug(`Next Seq ${nextSeqNo}`);
      seqNos.push(nextSeqNo);
    }

    return seqNos;
  }
  findSequenceV2(itemFrees: any[], orderItems: BlDetailEntity[], startSequenceNo: string) {
    if (itemFrees.length === 0) {
      return [];
    }

    const seqNos = [];
    const startSeqNo = +startSequenceNo;
    const lengthOfItemSale = 1;
    const lengthOfItemFree = itemFrees.length + lengthOfItemSale;
    // find sequence
    for (let i = 0; i < lengthOfItemFree; i++) {
      const indexOfArray = startSeqNo - 1 + i;
      if (orderItems[indexOfArray]?.solinetype === 'Z') {
        const foundItem = itemFrees.find(
          (itf) =>
            itf.free_sku === orderItems[indexOfArray].iprod ||
            itf.sale_sku === orderItems[indexOfArray].iprod
        );
        if (foundItem) {
          seqNos.push(orderItems[indexOfArray].soserlno);
        }
      }
    }

    return seqNos;
  }

  findQuataForItemFree(orderItemSaleQty: number, limitItemQty: number) {
    return Math.floor(orderItemSaleQty / limitItemQty);
  }

  async newSequencesOtherItems(
    order: Partial<BlHeaderEntity>,
    orderItems: BlDetailEntity[],
    currentOrderItem: BlDetailEntity,
    itemFrees: any[],
    queryRunner?: QueryRunner
  ) {
    // await this.orderItemRepository.removeItems(order.sono, queryRunner);
    let nextSeqNo = 1;
    let seqNos = [currentOrderItem.soserlno];
    if (currentOrderItem.solinetype === 'Z') {
      seqNos = this.findSequenceV2(itemFrees, orderItems, currentOrderItem.soserlno);
    }
    const newSequenceItems: BlDetailEntity[] = [];
    for (const item of orderItems) {
      // if (item.soserlno !== currentOrderItem.soserlno) {
      if (!seqNos.includes(item.soserlno)) {
        const newSequenceItem = {
          ...item,
          soserlno: NumberHelper.numberFormatPrefix000(nextSeqNo),
        };
        newSequenceItems.push(newSequenceItem);
        nextSeqNo += 1;
      }
      // }
    }

    // await this.orderItemRepository.saveItems(newSequenceItems, queryRunner);

    // newSequenceItems.push(currentOrderItem);
    return newSequenceItems;
  }
  async newSequencesWithItems(
    order: Partial<BlHeaderEntity>,
    orderItems: BlDetailEntity[],
    currentOrderItems: BlDetailEntity[],
    queryRunner?: QueryRunner
  ) {
    await this.orderItemRepository.removeItems(order.sono, queryRunner);
    const newSequenceItems: BlDetailEntity[] = [...orderItems];
    let lastSeqNo = +orderItems[orderItems.length - 1]?.soserlno || 0;
    let nextSeqNo = lastSeqNo + 1;
    for (const item of currentOrderItems) {
      const newSequenceItem = {
        ...item,
        soserlno: NumberHelper.numberFormatPrefix000(nextSeqNo),
      };
      newSequenceItems.push(newSequenceItem);
      nextSeqNo += 1;
    }

    await this.orderItemRepository.addItems(newSequenceItems, queryRunner);

    // newSequenceItems.push(currentOrderItem);
    return newSequenceItems;
  }
}
