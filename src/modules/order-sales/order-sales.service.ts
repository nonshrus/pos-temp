import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DateHelper } from '../../helpers/date.helper';
import NumberUtils from '../../utils/number';
import { Connection, In, Not } from 'typeorm';
import { BlDetailEntity } from '../bills/entities/bl-detail.entity';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { ItemMember } from '../item-members/entities/item-member.entity';
import { ItemEntity } from '../items/entities/item.entity';
import { CreateSaleOrderItemDto } from './dto/create-sale-order-item.dto';
import { ItemBarcodeEntity } from '../items/entities/item-barcode.entity';
import { CreateSaleOrderDto } from './dto/create-sale-order.dto';
import { RunningService } from '../running/running.service';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { UpdateSaleOrderDto } from './dto/update-sale-order.dto';
import { CustomerEntity } from '../customers/entities/customer.entity';
import { ItemLineDiscountEntity } from '../items/entities/item-line-discount.entity';
import { NumberHelper } from 'src/helpers/number.helper';

@Injectable()
export class OrderSalesService {
  private logger = new Logger(OrderSalesService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly runningService: RunningService,
    private readonly blHeaderRepository: BlHeaderRepository,
  ) {}

  async getOrder(orderId: number) {
    return this.blHeaderRepository.findOne({ blh_pid: orderId });
  }

  async getOrderAndItems(orderId: number) {
    const [order, items] = await Promise.all([
      this.blHeaderRepository.findOne({
        where: { blh_pid: orderId },
      }),
      this.getOrderItems(orderId),
    ]);

    return { ...order, items: items };
  }

  async getOrderItems(orderId: number) {
    const items = await this.myposConnection.manager.find(BlDetailEntity, {
      relations: ['unit'],
      where: { blh_pid: orderId },
    });

    const itemHasProduct = await Promise.all(
      items.map(async (item) => {
        const barcode = item.iprod;
        const product = await this.getProduct(barcode);
        return { ...item, product: product };
      }),
    );

    return itemHasProduct;
  }

  async getProduct(barcode: string) {
    return this.myposConnection.manager
      .createQueryBuilder(ItemEntity, 'item')
      .select(['iprod', 'untcode', 'ipunit3', 'iacst', 'idesc'])
      .leftJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
      .andWhere('item_barcode.barcode = :barcode', { barcode: barcode })
      .getRawOne();
  }

  // async getProductPriceMember(warehouse: string, barcode: string) {}

  async getPriceDiscountOnlyMember(warehouseCode: string, barcode: string) {
    const priceDiscountOnlyMember = await this.myposConnection.manager.findOne(ItemMember, {
      where: {
        member_warehouse: warehouseCode,
        member_barcode: barcode,
      },
    });

    return priceDiscountOnlyMember;
  }

  async getPriceDiscountsOnlyMember(warehouseCode: string) {
    const priceDiscountOnlyMember = await this.myposConnection.manager.find(ItemMember, {
      where: {
        member_warehouse: warehouseCode,
      },
    });

    return priceDiscountOnlyMember;
  }

  async createOrder(createSaleOrderDto: CreateSaleOrderDto) {
    this.logger.log('[service] Create sale order');
    const { username, warehouse_code, pos_no, flag, customer_code, customer_branch_code } =
      createSaleOrderDto;

    try {
      const dateFormat = DateHelper.getDateFormatYYMMDD();
      const whsCodeFormat = NumberUtils.numberFormatPrefix000(parseInt(warehouse_code));

      const runningType = 'BL';
      const runningNo = await this.runningService.getRunningNo(
        warehouse_code,
        pos_no.toString(),
        runningType,
      );
      const runningNoFormat = NumberUtils.numberFormatPrefix0000(parseInt(runningNo));

      const customerGuest = '0000';
      const customerBranch = '00000';
      const soFlag = 'P';

      const order = new BlHeaderEntity();

      order.sono = `BL${whsCodeFormat}${pos_no}-${dateFormat}-${runningNoFormat}`;
      order.sodate = DateHelper.getDateTimeFormat00();
      order.soduedate = DateHelper.getDateTimeFormat();
      order.sotime = DateHelper.getTime();

      order.uname = username;
      order.cstcode = customer_code || customerGuest;
      order.cstbcode = customer_branch_code || customerBranch;

      order.soflag = flag || soFlag;
      order.sotowhs = warehouse_code;
      order.soposno = pos_no.toString();

      this.logger.log('new sono ' + order.sono);

      const createOrderSale = await this.blHeaderRepository.save(order);
      return createOrderSale;
    } catch (error) {}
  }

  async createOrderItem(orderId: number, createSaleOrderItemDto: CreateSaleOrderItemDto) {
    const { sale_qty, unit_conversion, barcode } = createSaleOrderItemDto;

    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const queryHeader = queryRunner.manager.findOne(BlHeaderEntity, {
        where: { blh_pid: orderId },
      });
      const queryDetails = queryRunner.manager.find(BlDetailEntity, {
        where: { blh_pid: orderId },
      });

      const queryProduct = queryRunner.manager
        .createQueryBuilder(ItemEntity, 'item')
        .select(['iprod', 'untcode', 'ipunit3', 'iacst'])
        .leftJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
        .andWhere('item_barcode.barcode = :barcode', { barcode: barcode })
        .getRawOne();

      const [orderSale, orderSaleDetails, product] = await Promise.all([
        queryHeader,
        queryDetails,
        queryProduct,
      ]);

      if (!product) {
        throw new NotFoundException('Product ' + barcode + ' not found');
      }

      const { blh_pid, sono, sotowhs, cstcode } = orderSale;
      const { untcode, ipunit3, iacst } = product;

      const price = ipunit3;
      const cost = iacst;
      const unitCode = untcode;
      const saleQty = sale_qty;
      const unitConversion = unit_conversion || 1.0;
      const saleWarehouse = sotowhs;
      const customerCode = cstcode;

      const queryProductOnlyMember = queryRunner.manager.findOne(ItemMember, {
        where: {
          member_warehouse: saleWarehouse,
          member_barcode: barcode,
        },
      });
      const queryCountSeqNo = queryRunner.manager.count(BlDetailEntity, {
        where: { blh_pid: orderId },
      });

      const [productOnlyMember, countSeqNo] = await Promise.all([
        queryProductOnlyMember,
        queryCountSeqNo,
      ]);
      const guestCustomer = '0000' || '00000';
      const isCustomerMember = customerCode !== guestCustomer;
      const isProductForMember = productOnlyMember?.member_barcode === barcode ? true : false;
      const discountPercent = parseFloat(productOnlyMember?.member_discount) || 0.0;
      const discountAmount = discountPercent >= 1 && parseFloat(price) / discountPercent;
      const priceDiscount =
        (isCustomerMember &&
          isProductForMember &&
          NumberUtils.numberFormat2digit(discountAmount)) ||
        '0.00';
      const nextSeqNo = NumberUtils.numberFormatPrefix000(countSeqNo + 1);
      const itemQty = parseFloat(saleQty) * parseFloat(unitConversion.toString());
      const itemAmount =
        parseFloat(saleQty) * (parseFloat(price.toString()) - parseFloat(priceDiscount));

      this.logger.log('Before create item of sale order');
      const paramsNewItem: Partial<BlDetailEntity> = {
        blh_pid: blh_pid,
        iprod: barcode,
        sono: sono,
        sopricunit: NumberUtils.numberFormat2digit(price),
        sopricdisc: priceDiscount,
        socstunit: NumberUtils.numberFormat2digit(cost),
        untcode: unitCode,
        untconv: NumberUtils.numberFormat2digit(unitConversion),
        qty: NumberUtils.numberFormat2digit(itemQty),
        soqty: NumberUtils.numberFormat2digit(parseFloat(saleQty)),
        solineamt: NumberUtils.numberFormat2digit(itemAmount),
        soserlno: nextSeqNo,
        soinserttime: DateHelper.getTime(),
      };

      if (isCustomerMember && isProductForMember) {
        paramsNewItem.solinetype = 'H';
      }

      const newSoLineAmount = parseFloat(paramsNewItem.solineamt);
      const lastTotalAmount = orderSaleDetails.reduce(
        (sum, d) => parseFloat(d.solineamt) + sum,
        0.0,
      );
      const nextTotalAmount = lastTotalAmount + newSoLineAmount;

      this.logger.log(paramsNewItem);

      const queryCreateDetail = queryRunner.manager.insert(BlDetailEntity, paramsNewItem);
      const resCreateDetail = await queryCreateDetail;
      this.logger.log('After create item of sale order');
      const { bld_pid } = resCreateDetail.generatedMaps[0];
      if (!bld_pid) {
        throw new InternalServerErrorException('something wrong create item detail');
      }

      this.logger.log('Before update header');
      const paramsUpdateHeader = {
        soamount: NumberUtils.numberFormat2digit(nextTotalAmount),
      };

      const queryUpdateHeader = queryRunner.manager.update(
        BlHeaderEntity,
        {
          blh_pid: blh_pid,
        },
        paramsUpdateHeader,
      );
      await queryUpdateHeader;
      this.logger.log('After update header');

      const queryGetLastUpdate = queryRunner.manager.findOneOrFail(BlDetailEntity, {
        bld_pid: bld_pid,
      });
      const resGetLastUpdate = await queryGetLastUpdate;

      await queryRunner.commitTransaction();

      return resGetLastUpdate;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();

      if (error.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('duplicate id');
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('something wrong');
    } finally {
      await queryRunner.release();
    }
  }

  async updateOrder(orderId: number, body: UpdateSaleOrderDto) {
    this.logger.log(`Starting Update Order ${orderId} `);
    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const queryHeader = queryRunner.manager.findOne(BlHeaderEntity, {
        where: { blh_pid: orderId },
      });

      const [foundOrder] = await Promise.all([queryHeader]);

      if (!foundOrder) {
        throw new HttpException('Not found Order ' + orderId, HttpStatus.NOT_FOUND);
      }

      const {
        username,
        warehouse_code,
        pos_no,
        flag,
        customer_code,
        customer_branch_code,
        remark,
      } = body;
      // step 1: Update Header
      const paramsToUpdate: Partial<BlHeaderEntity> = {};
      if (username) paramsToUpdate.uname = username;
      if (flag) paramsToUpdate.soflag = flag;
      if (customer_code) paramsToUpdate.cstcode = customer_code;
      if (customer_branch_code) paramsToUpdate.cstbcode = customer_branch_code;
      if (pos_no) paramsToUpdate.soposno = pos_no.toString();
      if (warehouse_code) paramsToUpdate.sotowhs = warehouse_code;
      if (remark) paramsToUpdate.soremark = remark;

      const queryUpdateOrder = queryRunner.manager
        .createQueryBuilder()
        .update(BlHeaderEntity)
        .set(paramsToUpdate)
        .where('blh_pid = :id', { id: orderId })
        .execute();

      await queryUpdateOrder;
      this.logger.log(`Update Order ${orderId} successfully `);

      // FIXME: 2. After customer change checking discount for customer member
      if (customer_code) {
        const queryHeader = queryRunner.manager.findOne(BlHeaderEntity, {
          where: { blh_pid: orderId },
        });
        const queryOrderItems = queryRunner.manager.find(BlDetailEntity, {
          where: { blh_pid: orderId },
        });
        const [foundOrder, foundOrderItems] = await Promise.all([queryHeader, queryOrderItems]);

        let orderTotalAmount = 0;

        await Promise.all(
          foundOrderItems.map(async (foundOrderItem) => {
            const barcode = foundOrderItem.iprod;
            const saleQty = foundOrderItem.soqty;

            const queryProductsOnlyMember = queryRunner.manager.findOne(ItemMember, {
              where: {
                member_warehouse: foundOrder.sotowhs,
                member_barcode: barcode,
              },
            });
            const queryCustomer = queryRunner.manager.findOne(CustomerEntity, {
              where: {
                cstcode: customer_code,
              },
            });
            const [FoundProductOnlyMember, foundCustomer] = await Promise.all([
              queryProductsOnlyMember,
              queryCustomer,
            ]);

            const price = foundOrderItem.sopricunit;
            let lineType = foundOrderItem.solinetype;
            // Customer checking
            const customerCode = foundCustomer?.cstcode;
            const guestCustomer = '0000' || '00000';
            const isCustomerMember = (foundCustomer && customerCode !== guestCustomer) || false;
            if (isCustomerMember) {
              this.logger.log(`Customer ${customer_code} is member`);
            } else {
              this.logger.log(`Customer ${customer_code} is not member`);
            }

            // Product member Checking
            const isProductForMember =
              FoundProductOnlyMember?.member_barcode === barcode ? true : false;
            const discountPercent = parseFloat(FoundProductOnlyMember?.member_discount) || 0.0;
            const discountAmount = discountPercent >= 1 && parseFloat(price) / discountPercent;

            const priceDiscount =
              (isCustomerMember &&
                isProductForMember &&
                NumberUtils.numberFormat2digit(discountAmount)) ||
              '0.00';

            if (isCustomerMember && isProductForMember) {
              lineType = 'H';
            } else {
              if (lineType === 'H') {
                lineType = 'D';
              }
            }

            // Amount Of item
            const itemAmount =
              parseFloat(saleQty) * (parseFloat(price.toString()) - parseFloat(priceDiscount));

            // Param To Update Item
            const paramsToUpdateItem: Partial<BlDetailEntity> = {
              sopricunit: NumberUtils.numberFormat2digit(parseFloat(price)),
              sopricdisc: priceDiscount,
              solineamt: NumberUtils.numberFormat2digit(itemAmount),
              solinetype: lineType,
            };

            await queryRunner.manager.update(
              BlDetailEntity,
              {
                bld_pid: foundOrderItem.bld_pid,
              },
              paramsToUpdateItem,
            );

            orderTotalAmount += itemAmount;
          }),
        );
        const nextTotalAmount = orderTotalAmount;

        // Update last soamount
        const paramsUpdateHeader = {
          soamount: NumberUtils.numberFormat2digit(nextTotalAmount),
        };

        await queryRunner.manager.update(
          BlHeaderEntity,
          {
            blh_pid: orderId,
          },
          paramsUpdateHeader,
        );

        const queryGetLastUpdate = queryRunner.manager.findOne(BlHeaderEntity, {
          blh_pid: orderId,
        });
        const resGetLastUpdate = await queryGetLastUpdate;
        this.logger.log('After Update completed', resGetLastUpdate);
      }

      await queryRunner.commitTransaction();
      return true;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();
      return false;
    } finally {
      queryRunner.release();
    }
  }

  /*
  -- "N"= สินค้าที่ขายปกติ
  -- "B"= สินค้าบุฟเฟต์
  -- "D"= สินค้าลดราคา
  -- "E"= สินค้าแลกซื้อ
  -- "S"= สินค้าชุด/จับคู่
  -- "C"= สินค้ายกเลิก  (*** ไม่โอนให้ Odoo ***)
  */

  cancelOrderItem(orderId: number, orderItemId: string) {}

  async updateOrderItem(
    orderId: number,
    orderItemId: number,
    updateOrderItem = {
      line_type: 'C',
      price_discount: '0.00',
      sale_qty: '1.00',
      unit_conversion: '1.00',
    },
  ) {
    this.logger.log('--> start process <-- Update order item');
    this.logger.log(`Update item ${orderItemId} on order ${orderId}`);
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [foundOrder, foundOrderItem] = await Promise.all([
        queryRunner.manager.findOne(BlHeaderEntity, {
          where: { blh_pid: orderId },
        }),
        queryRunner.manager.findOne(BlDetailEntity, {
          where: { bld_pid: orderItemId },
        }),
      ]);

      if (!foundOrder) {
        throw new BadRequestException(`Update Order ${orderId} is wrong`);
      }

      if (!foundOrderItem) {
        throw new BadRequestException(`Update Order item ${orderItemId} is wrong`);
      }

      const lineType = updateOrderItem?.line_type.toUpperCase();
      const warehouseCode = foundOrder.sotowhs;

      // status cancel
      if (lineType === 'C') {
        const initDiscount = '0.00';
        const updateParam: Partial<BlDetailEntity> = {
          bldstatus: 'C',
          solinetype: 'C',
          socanceltime: DateHelper.getTime(),

          sopricdisc: NumberUtils.numberFormat2digit(parseFloat(initDiscount)),
          untconv: '1.00',
          qty: '0.00',
          solineamt: '0.00',
        };
        // Update Order item

        await queryRunner.manager.update(BlDetailEntity, { bld_pid: orderItemId }, updateParam);
        this.logger.log(`Cancel Order Item ${orderItemId} completed`);

        // Reset line amount
        const initialLineAmount = '0.00';
        const newSoLineAmount = parseFloat(initialLineAmount);
        const oldTotalAmount =
          parseFloat(foundOrder.soamount) - parseFloat(foundOrderItem.solineamt);
        const nextTotalAmount = oldTotalAmount + newSoLineAmount;

        const paramsUpdateOrder = {
          soamount: NumberUtils.numberFormat2digit(nextTotalAmount),
        };

        await queryRunner.manager.update(
          BlHeaderEntity,
          { blh_pid: foundOrder.blh_pid },
          paramsUpdateOrder,
        );

        const response = await queryRunner.manager.findOne(BlDetailEntity, {
          bld_pid: orderItemId,
        });

        await queryRunner.commitTransaction();
        return response;
      }

      // state promotion
      const promotionAllowedLineTypes = ['B', 'M', 'P', 'X'];
      const isLinePromotion = promotionAllowedLineTypes.includes(lineType) && warehouseCode;

      if (isLinePromotion) {
        this.logger.log(`Item  ${orderItemId} discount promotion`);
        const promotionLineDiscount = await queryRunner.manager.findOne(ItemLineDiscountEntity, {
          where: {
            ldwhs: warehouseCode,
            ldgroup: lineType,
            ldstatus: 'O',
          },
        });

        const creditLimit = promotionLineDiscount.ldcreditlimit + '';

        if (promotionLineDiscount.ldcreditlimit < 1) {
          this.logger.log(`Item  ${orderItemId} discount promotion credit balance ${creditLimit}`);
          throw new BadRequestException(`Credit limit less then 1`);
        }

        // limit credit use discount promotion
        if (promotionLineDiscount) {
          const creditLimitBalance =
            parseFloat(creditLimit) - parseFloat(updateOrderItem.price_discount);
          const lineDiscountParams = {
            ldcreditlimit: creditLimitBalance,
          };
          this.logger.log(
            `Item  ${orderItemId} discount promotion credit use balance ${creditLimitBalance}`,
          );
          await queryRunner.manager.update(
            ItemLineDiscountEntity,
            { ldwhs: warehouseCode, ldgroup: lineType },
            lineDiscountParams,
          );
        }
      }

      // calculate current line amount change sale qty
      const unitConversionValue = updateOrderItem?.unit_conversion
        ? parseFloat(updateOrderItem.unit_conversion)
        : parseFloat(foundOrderItem.untconv);
      const saleQtyValue = updateOrderItem?.sale_qty
        ? parseFloat(updateOrderItem?.sale_qty)
        : parseFloat(foundOrderItem.soqty);
      const lineAmountValue = parseFloat(foundOrderItem.sopricunit);
      const lineDiscountValue = updateOrderItem?.price_discount
        ? parseFloat(updateOrderItem?.price_discount)
        : parseFloat(foundOrderItem.sopricdisc);

      const qty = saleQtyValue * unitConversionValue;
      const lineNetAmount = (lineAmountValue - lineDiscountValue) * qty;

      const updateParam: Partial<BlDetailEntity> = {
        solinetype: lineType,
        soqty: NumberUtils.numberFormat2digit(saleQtyValue),
        sopricdisc: NumberUtils.numberFormat2digit(lineDiscountValue),
        untconv: NumberUtils.numberFormat2digit(unitConversionValue) || '1.00',
        qty: NumberUtils.numberFormat2digit(qty) || '0.00',
        solineamt: NumberUtils.numberFormat2digit(lineNetAmount) || '0.00',
      };

      // Update Order Item
      await queryRunner.manager.update(BlDetailEntity, { bld_pid: orderItemId }, updateParam);
      this.logger.log(`Update Order Item ${orderItemId} completed`);

      // Update Balance Amount To Order
      const newSoLineAmount = lineNetAmount;
      const oldTotalAmount = parseFloat(foundOrder.soamount) - parseFloat(foundOrderItem.solineamt);
      const nextTotalAmount = oldTotalAmount + newSoLineAmount;

      const paramsUpdateOrder = {
        soamount: NumberUtils.numberFormat2digit(nextTotalAmount),
      };
      await queryRunner.manager.update(
        BlHeaderEntity,
        { blh_pid: foundOrder.blh_pid },
        paramsUpdateOrder,
      );

      const response = await queryRunner.manager.findOne(BlDetailEntity, {
        bld_pid: orderItemId,
      });

      await queryRunner.commitTransaction();
      return response;
    } catch (error) {
      this.logger.error(error);

      await queryRunner.rollbackTransaction();

      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      this.logger.log('--> end process <-- Update order item');
      await queryRunner.release();
    }
  }

  async summaryOrder(orderId: number) {
    this.logger.log('--> start process<-- Summary order' + orderId);
    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [foundOrder, foundOrderItems] = await Promise.all([
        queryRunner.manager.findOne(BlHeaderEntity, {
          where: { blh_pid: orderId },
        }),
        queryRunner.manager.find(BlDetailEntity, {
          where: { blh_pid: orderId },
        }),
      ]);

      const orderItemsActive = foundOrderItems.filter((detail) => detail.bldstatus !== 'C');
      const barcodes = orderItemsActive.map((item) => {
        return item.iprod;
      });
      const duplicateBarcode = [...new Set(barcodes)];

      // Clean Item List Barcode
      // !FIXME: มาปรับ logic ใหม่
      const summaryQty = duplicateBarcode.map(async (barcode) => {
        const items = await queryRunner.manager
          .createQueryBuilder(BlDetailEntity, 'bld')
          .select('bld.bld_pid', 'bld_pid')
          .addSelect('bld.iprod', 'iprod')
          .addSelect('bld.untconv', 'untconv')
          .addSelect('bld.sopricunit', 'sopricunit')
          .addSelect('bld.untcode', 'untcode')
          .addSelect('bld.solinetype', 'solinetype')
          .addSelect('bld.sopricdisc', 'sopricdisc')
          .addSelect('bld.soqty', 'soqty')
          .where('bld.blh_pid = :order_id', {
            order_id: orderId,
          })
          .andWhere('bld.iprod = :barcode', { barcode: barcode })
          .orderBy('bld.soserlno', 'ASC')
          .getRawMany();

        const typeOfBarcode = items.map((item) => item.solinetype);
        const unitCodeOfBarcode = items.map((item) => item.untcode);
        const allTypeOfBarcode = [...new Set(typeOfBarcode)];
        const allUnitCodeOfBarcode = [...new Set(unitCodeOfBarcode)];

        const computed = allTypeOfBarcode.map(async (type) => {
          // ถ้า type D ไม่ต้อง รวม type
          // if (type === 'D') {
          //   this.logger.log(' type of barcode is D not merge type');
          //   return;
          // }

          const itemsSameType = items.filter((i) => i.solinetype === type);
          const sumQtySameType: number = itemsSameType.reduce(
            (sum, i) => sum + parseFloat(i.soqty),
            0.0,
          );

          const firstItemId = itemsSameType[0].bld_pid;
          const untconv = itemsSameType[0].untconv;
          const sopricunit = itemsSameType[0].sopricunit;
          const sopricdisc = itemsSameType[0].sopricdisc;
          const soqty = sumQtySameType;

          this.logger.log('items same type', itemsSameType);
          this.logger.log('item sum soqty ' + soqty);

          if (itemsSameType.length > 1) {
            const itemsToRemove = itemsSameType.filter((item) => item.bld_pid !== firstItemId);
            const itemIdsToRemove = itemsToRemove.map((itemRemove) => itemRemove.bld_pid);
            this.logger.log('item to remove', itemIdsToRemove);
            // ลบตัวซ้ำ
            await queryRunner.manager.delete(BlDetailEntity, {
              bld_pid: In(itemIdsToRemove),
            });
          }

          const totalQty = parseFloat(soqty.toString()) * parseFloat(untconv);
          const lineAmount =
            parseFloat(soqty.toString()) * (parseFloat(sopricunit) - parseFloat(sopricdisc));

          const prepareParams: Partial<BlDetailEntity> = {
            soqty: NumberHelper.numberFormat2digit(soqty),
            qty: NumberHelper.numberFormat2digit(totalQty),
            solineamt: NumberHelper.numberFormat2digit(lineAmount),
          };

          // อัพเดต new soqty
          await queryRunner.manager.update(BlDetailEntity, { bld_pid: firstItemId }, prepareParams);
        });

        await Promise.all(computed);
      });

      await Promise.all(summaryQty);

      // update new total Amount
      const [orderItemsAfterSummaryQty] = await Promise.all([
        queryRunner.manager.find(BlDetailEntity, {
          where: { blh_pid: orderId, solinetype: Not('C') },
        }),
      ]);
      this.logger.debug('Order Items after summary qty -> ', orderItemsAfterSummaryQty);
      // const orderSaleLineAmountToUpdate = orderItemsAfterSummaryQty.filter(
      //   (detail) => detail.bldstatus !== 'C',
      // );
      // this.logger.debug('orderSaleLineAmountToUpdate: ' + orderSaleLineAmountToUpdate);
      const newTotalAmount = orderItemsAfterSummaryQty.reduce(
        (sum, d) => parseFloat(d.solineamt) + sum,
        0.0,
      );
      this.logger.debug('New total amount -> ' + newTotalAmount);
      const orderDiscount =
        parseFloat(foundOrder.sodisc_bill) + parseFloat(foundOrder.sodisc_score);
      this.logger.debug('cal order discount: ' + orderDiscount);

      const updateParam: Partial<BlHeaderEntity> = {
        // sostatus: 'U',
        // soduedate: DateHelper.getDateTimeFormat00(),
        // มูลค่ารวม
        soamount: NumberUtils.numberFormat2digit(newTotalAmount),
        // มูลค่าส่วนลดรวม
        sodisc: NumberUtils.numberFormat2digit(orderDiscount),
      };

      this.logger.debug('save order new amount -> ', updateParam);
      await queryRunner.manager.update(BlHeaderEntity, { blh_pid: orderId }, updateParam);

      const getOrderSaleLastAfterUpdate = await queryRunner.manager.findOne(
        BlHeaderEntity,
        {
          blh_pid: orderId,
        },
        { relations: ['items'] },
      );

      await queryRunner.commitTransaction();
      return getOrderSaleLastAfterUpdate;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();
      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      await queryRunner.release();
      this.logger.log('--> end process <-- Summary order' + orderId);
    }
  }

  async paymentOrder(orderId: number) {
    this.logger.log('--> start process <-- Payment order' + orderId);

    const updateOrderParam: Partial<BlHeaderEntity> = {
      sostatus: 'U',
      blh_link: 'U',
      soclosetime: DateHelper.getTime(),
      soduedate: DateHelper.getDateTimeFormat00(),
    };
    const updateOrderItemParam: Partial<BlDetailEntity> = {
      bld_link: 'U',
    };

    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [foundOrder, foundOrderItems] = await Promise.all([
        queryRunner.manager.findOne(BlHeaderEntity, {
          where: { blh_pid: orderId },
        }),
        queryRunner.manager.find(BlDetailEntity, {
          where: { blh_pid: orderId },
        }),
      ]);

      // calculate tax to save
      const afterDiscount = NumberHelper.numberFormat2digit(
        parseFloat(foundOrder.soamount) - parseFloat(foundOrder.sodisc),
      );

      const calculateInsideTax = (7.0 * parseFloat(afterDiscount)) / 107.0;

      const taxAmount = NumberHelper.numberFormat2digit(calculateInsideTax);
      const productAmount = NumberHelper.numberFormat2digit(
        parseFloat(afterDiscount) - parseFloat(taxAmount),
      );
      const netAmountWithTax = NumberHelper.numberFormat2digit(
        parseFloat(productAmount) + parseFloat(taxAmount),
      );

      // หลังส่วนลด
      updateOrderParam.soafterdisc = afterDiscount;
      updateOrderParam.soprodamt = productAmount;
      // จำนวนภาษี
      updateOrderParam.sotax = taxAmount;
      // มูลค่ารวม
      updateOrderParam.sonetamt = netAmountWithTax;

      // Order Item uplink U
      await queryRunner.manager.update(BlDetailEntity, { blh_pid: orderId }, updateOrderItemParam);
      // Order uplink U
      await queryRunner.manager.update(BlHeaderEntity, { blh_pid: orderId }, updateOrderParam);

      // step 3 : re-balance member score
      const guestCustomer = '0000' || '00000';
      const isCustomerMember = foundOrder.cstcode.trim() !== guestCustomer;

      if (isCustomerMember) {
        this.logger.log(`is customer member ${foundOrder.cstcode}`);
        this.logger.log(`customer score before ${foundOrder.score_blf}`);
        const scoreExchange = parseFloat(foundOrder.score_bal?.toString());
        this.logger.log(`customer score new balance ${scoreExchange}`);
        if (scoreExchange < 1)
          throw new BadRequestException('Something wrong score exchange over balance');
        await queryRunner.manager.update(
          CustomerEntity,
          { cstcode: foundOrder.cstcode },
          { score_aval: scoreExchange },
        );
        this.logger.log('update score_aval on customer success');
      }

      const getOrderSaleLastAfterUpdate = await queryRunner.manager.findOne(
        BlHeaderEntity,
        {
          blh_pid: orderId,
        },
        { relations: ['items'] },
      );

      await queryRunner.commitTransaction();

      return getOrderSaleLastAfterUpdate;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();
      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      await queryRunner.release();
      this.logger.log('--> end process <-- Payment order' + orderId);
    }
  }
}
