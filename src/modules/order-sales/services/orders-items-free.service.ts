import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { BlDetailEntity } from '../../../modules/bills/entities/bl-detail.entity';
import { BlHeaderEntity } from '../../../modules/bills/entities/bl-header.entity';
import { ItemFreebiesEntity } from '../../../modules/items/entities/item-freebies.entity';
import { In, QueryRunner } from 'typeorm';
import { CreateSaleOrderItemDto, UpdateOrderItemDto } from '../dto';
import { ProductsService } from '../../../modules/products/products.service';
import { NumberHelper } from '../../../helpers/number.helper';
import { DateHelper } from '../../../helpers/date.helper';
import { OrdersItemsHelper } from '../helpers/orders-items.helper';

@Injectable()
export class OrdersItemsFreeService {
  private readonly logger = new Logger(OrdersItemsFreeService.name);

  constructor(
    private readonly productsService: ProductsService,
    private readonly ordersItemsHelper: OrdersItemsHelper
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
    const quota = Math.floor(+orderItemDto.sale_qty / +itemFrees[0].sale_qty);

    if (quota === 0) {
      _newOrderItems.push(_newOrderItem);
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
        iprod: barcode,
        solinetype: 'Z',
      };

      _newOrderItems.push(params);

      const productsFromDB = await this.productsService.getProductWithListBarcodeOnlyActive(
        freeBarcodes,
        queryRunner
      );

      items.forEach((b, nextIndex) => {
        const product = productsFromDB.find((p) => p.barcode === b);
        const itemFreesFromDb = itemFrees.find((p) => p.free_sku === b);
        if (!product) throw new NotFoundException(`Product ${b} not found`);

        const nextSeqNo = NumberHelper.numberFormatPrefix000(lastSeqNo + 1 + nextIndex);
        const barcode = product.barcode;

        const cost = product.iacst;

        const freeQty = quota * +itemFreesFromDb.free_qty;

        const unitOfMeasure = product.untcode;

        const params: Partial<BlDetailEntity> = {
          ..._newOrderItem,
          iprod: barcode,
          solinetype: 'Z',
          soserlno: nextSeqNo,
          sopricunit: '0.00',
          socstunit: NumberHelper.numberFormat2digit(parseFloat(cost)) || '0.00',
          untcode: unitOfMeasure,
          soqty: NumberHelper.numberFormat2digit(freeQty) || '0.00',
        };

        _newOrderItems.push(params);
      });
    }

    //     itemFrees.forEach((item, nextIndex) => {
    //       const product = productsFound.find((p) => p.barcode === item.free_sku);
    //       if (!product) throw new NotFoundException(`Product ${item.free_sku} not found`);
    //       const nextSeqNo = NumberHelper.numberFormatPrefix000(lastSeqNo + 1 + nextIndex);

    //       const barcode = product.barcode;

    //       const cost = product.iacst;

    //       const freeQty = quota * +item.free_qty;

    //       const unitOfMeasure = product.untcode;

    //       const params: Partial<BlDetailEntity> = {
    //         ..._newOrderItem,
    //         iprod: barcode,
    //         solinetype: 'Z',
    //         soserlno: nextSeqNo,
    //         sopricunit: '0.00',
    //         socstunit: NumberHelper.numberFormat2digit(parseFloat(cost)) || '0.00',
    //         untcode: unitOfMeasure,
    //         // untconv: NumberHelper.numberFormat2digit(unitOfConvention),
    //         soqty: NumberHelper.numberFormat2digit(freeQty) || '0.00',
    //       };

    //       _newOrderItems.push(params);
    //     });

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

    const _newOrderItem = { ...newOrderItem };
    const _newOrderItems = [];

    // TODO: Remove this
    // const itemFrees = await this.promotionsItemFreeService.getItemsBySaleSku(
    //   barcode,
    //   warehouseCode
    // );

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
        const _newOrderItems = await this.cancelItem(
          order,
          orderItems,
          newOrderItem,
          orderItemDto,
          itemFrees,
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
          item.solineamt = NumberHelper.numberFormat2digit(
            this.ordersItemsHelper.sumItemAmount(item)
          );
          item.qty = NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemQty(item));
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
          item.solineamt = NumberHelper.numberFormat2digit(
            this.ordersItemsHelper.sumItemAmount(item)
          );
          item.qty = NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemQty(item));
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

  async cancelItem(
    order: Partial<BlHeaderEntity>,
    orderItems: Partial<BlDetailEntity>[],
    newOrderItem: Partial<BlDetailEntity>,
    orderItemDto: CreateSaleOrderItemDto | UpdateOrderItemDto,
    itemFrees: Partial<ItemFreebiesEntity>[],
    queryRunner?: QueryRunner
  ) {
    const warehouseCode = order.sotowhs;
    const barcode = newOrderItem.iprod;

    const _newOrderItem = { ...newOrderItem };
    const _newOrderItems = [];

    // TODO: Remove this
    // const itemFrees = await this.promotionsItemFreeService.getItemsBySaleSku(
    //   barcode,
    //   warehouseCode
    // );

    if (itemFrees.length > 0) {
      const setIndex = 0;
      // itemFrees.forEach((s, _index) => {
      //   // if (s.free_sku === _newOrderItem.iprod) {
      //   setIndex = _index;
      //   // }
      // });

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
}
