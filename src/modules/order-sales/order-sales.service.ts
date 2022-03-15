import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DateHelper } from '../../helpers/date.helper';
import NumberUtils from '../../utils/number';
import { Connection, In } from 'typeorm';
import { BlDetailEntity } from '../bills/entities/bl-detail.entity';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { ItemMember } from '../item-members/entities/item-member.entity';
import { ItemEntity, ItemUnit } from '../items/entities/item.entity';
import { CreateSaleOrderItemDto } from './dto/create-sale-order-item.dto';
import { ItemBarcodeEntity } from '../items/entities/item-barcode.entity';
import { CreateSaleOrderDto } from './dto/create-sale-order.dto';
import { RunningService } from '../running/running.service';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { UpdateSaleOrderDto } from './dto/update-sale-order.dto';
import { CustomerEntity } from '../customers/entities/customer.entity';
import { UnitEntity } from '../items/entities/unit.entity';
import { ItemUnitEntity } from '../items/entities/item-unit.entity';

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

  async getProduct(barcode: string) {
    return this.myposConnection.manager
      .createQueryBuilder(ItemEntity, 'item')
      .select(['iprod', 'untcode', 'ipunit3', 'iacst', 'idesc'])
      .leftJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
      .andWhere('item_barcode.barcode = :barcode', { barcode: barcode })
      .getRawOne();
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

    // .createQueryBuilder(BlDetailEntity, 'item')
    // // .select('iprod')
    // // .addSelect(['unit.untcode', 'unit.untdesc'])
    // // .innerJoin(ItemUnitEntity, 'unit', 'unit.untcode = item.untcode')
    // .where({ blh_pid: orderId })
    // .getMany()
  }

  async createOrder(createSaleOrderDto: CreateSaleOrderDto) {
    this.logger.log('[service] Create sale order');
    const { username, warehouse_code, pos_no, flag, customer_code, customer_branch_code } =
      createSaleOrderDto;

    try {
      const dateFormat = DateHelper.getDateFormatYYMMDD();
      // const dateFormat = getDateTHFormatYYMMDD();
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

      const queryHeader = queryRunner.manager.findOneOrFail(BlHeaderEntity, {
        where: { blh_pid: orderId },
      });
      const queryDetails = queryRunner.manager.find(BlDetailEntity, {
        where: { blh_pid: orderId },
      });
      // const queryProduct = queryRunner.manager.findOne(ItemEntity, {
      //   select: ['iprod', 'untcode', 'ipunit3', 'iacst'],
      //   where: { iprod: barcode },
      // });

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
      // const { soqty, untconv, sopricunit } = createBlDetailDto;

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
        // soinserttime: getTimeTZAsiaBangkok(),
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
        throw new BadRequestException('duplicate entity');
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
              // soinserttime: DateHelper.getTime(),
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
      // if (error.status === 404) {
      //   throw new NotFoundException(error.message);
      // }

      // throw new InternalServerErrorException('something wrong');
    } finally {
      queryRunner.release();
    }
  }
}
