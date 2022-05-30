import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { Connection, Not, QueryRunner } from 'typeorm';
import { RtHeaderRepository } from './repositories/rt-header.repository';
import { RtDetailRepository } from './repositories/rt-detail.repository';
import { UpdateRtDetailDto } from './dto/update-rt-detail.dto';
import { UpdateRtHeaderItemsDto } from './dto/update-rt-header-items.dto';
import { RtHeaderEntity } from './entities/rt-header.entity';
import { RtDetailEntity } from './entities/rt-detail.entity';
import { RtReasonRepository } from './repositories/rt-reason.repository';
import NumberUtils from 'src/utils/number';
import { BlDetailEntity } from '../bills/entities/bl-detail.entity';
import { GetAllOrderReturnQuery } from './dto/get-all-order-return-query';
import { DateHelper } from 'src/helpers/date.helper';
import { NumberHelper } from 'src/helpers/number.helper';
import { UpdateReturnItemDto } from './dto/update-return-item.dto';
import { UpdateReturnDto } from './dto';
import { WarehouseEntity } from '../warehouses/entities/warehouse.entity';
import { ProductsService } from '../products/products.service';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { CustomerBranchEntity, CustomerEntity } from '../customers/entities';
import { CustomerScoresService } from '../customers/customer-scores.service';
import { CreateReturnDto } from '../order-sales/dto';
import { RunningService } from '../running/running.service';

@Injectable()
export class OrderReturnsService {
  private logger = new Logger(OrderReturnsService.name);

  constructor(
    private myposConnection: Connection,
    private rtHeaderRepository: RtHeaderRepository,
    private rtDetailRepository: RtDetailRepository,
    private rtReasonRepository: RtReasonRepository,
    private readonly productsService: ProductsService,
    private readonly customerScoresService: CustomerScoresService,
    private readonly runningService: RunningService,
  ) {}

  async getAllOrderReturn(option: GetAllOrderReturnQuery = { limit: 100, offset: 0 }) {
    const { offset, limit, page, pageSize, date, pos_no, warehouse_code, status } = option;

    const _offset = (page && (page - 1) * pageSize) || offset;
    const _limit = pageSize || limit;

    const queryBuilder = this.rtHeaderRepository.createQueryBuilder('rt');
    // queryBuilder.select();
    queryBuilder.leftJoinAndSelect('rt.items', 'i');
    queryBuilder.leftJoin('i.product', 'product');
    queryBuilder.leftJoin('i.unit', 'unit');
    queryBuilder.addSelect('product.iprod');
    queryBuilder.addSelect('product.idesc');
    queryBuilder.addSelect('unit.untcode');
    queryBuilder.addSelect('unit.untdesc');
    // queryBuilder.addSelect('i.iprod');
    if (warehouse_code) {
      queryBuilder.andWhere({ rttowhs: warehouse_code });
    }
    if (status) {
      queryBuilder.andWhere({ rtstatus: status });
    }
    if (date) {
      queryBuilder.andWhere({ rtdate: DateHelper.getDateTimeFormat00(new Date(date)) });
    }
    queryBuilder.orderBy('rt.rtdate', 'DESC');
    queryBuilder.skip(_offset);
    queryBuilder.take(_limit);

    const result = await queryBuilder.getMany();

    if (pos_no) {
      return result.filter((item) => {
        const posNoInRow = item.rtno.substring(5, 6);
        this.logger.log('pos_no : ' + posNoInRow);
        return '' + pos_no === posNoInRow;
      });
    }

    return result;
  }

  async getReturn(returnNo: string) {
    return this.rtHeaderRepository.findOne({
      relations: [
        'items',
        'warehouse',
        'warehouse.tambon',
        'warehouse.amphur',
        'warehouse.province',
      ],
      where: { sono: returnNo },
    });
  }

  async getOneOrderReturn(orderReturnHeaderId: number) {
    return this.rtHeaderRepository.findOne({
      relations: [
        'items',
        'warehouse',
        'warehouse.tambon',
        'warehouse.amphur',
        'warehouse.province',
      ],
      where: { rth_pid: orderReturnHeaderId },
    });
  }

  async getReturnWithItems(returnNo: string, queryRunner?: QueryRunner) {
    const [returnResponse, returnItems] = await Promise.all([
      queryRunner
        ? queryRunner.manager.findOne(RtHeaderEntity, {
            where: { rtno: returnNo },
          })
        : this.myposConnection.manager.findOne(RtHeaderEntity, {
            where: { rtno: returnNo },
          }),
      queryRunner
        ? queryRunner.manager.find(RtDetailEntity, {
            where: { rtno: returnNo },
          })
        : this.myposConnection.manager.find(RtDetailEntity, {
            where: { rtno: returnNo },
          }),
    ]);

    if (!returnResponse) {
      throw new ForbiddenException(`Return Not found ${returnNo}`);
    }

    const [warehouse, customer, customerBranch] = await Promise.all([
      queryRunner
        ? queryRunner.manager.findOne(WarehouseEntity, {
            where: { wmwhs: returnResponse?.rttowhs },
            relations: ['tambon', 'amphur', 'province'],
          })
        : this.myposConnection.manager.findOne(WarehouseEntity, {
            where: { wmwhs: returnResponse?.rttowhs },
            relations: ['tambon', 'amphur', 'province'],
          }),
      queryRunner
        ? queryRunner.manager.findOne(CustomerEntity, {
            where: { cstcode: returnResponse?.cstcode },
            select: ['cstcode', 'cstname', 'csttype'],
            relations: ['title'],
          })
        : this.myposConnection.manager.findOne(CustomerEntity, {
            where: { cstcode: returnResponse?.cstcode },
            select: ['cstcode', 'cstname', 'csttype'],
            relations: ['title'],
          }),
      queryRunner
        ? queryRunner.manager.findOne(CustomerBranchEntity, {
            where: { cstcode: returnResponse?.cstcode, cstbcode: returnResponse?.cstbcode },
            select: ['cstcode', 'cstbcode', 'cstbname'],
          })
        : this.myposConnection.manager.findOne(CustomerBranchEntity, {
            where: { cstcode: returnResponse?.cstcode, cstbcode: returnResponse?.cstbcode },
            select: ['cstcode', 'cstbcode', 'cstbname'],
          }),
    ]);

    const itemsWithProduct = await Promise.all(
      returnItems.map(async (returnItem) => {
        const [product, unit, bill] = await Promise.all([
          this.productsService.getProductWithBarcode(returnItem.iprod),
          this.productsService.getProductUnit(returnItem.untcode),
          this.myposConnection.manager.findOne(BlDetailEntity, {
            where: { sono: returnResponse?.rtsono, iprod: returnItem.iprod, solinetype: Not('C') },
            select: ['sono', 'soqty', 'retqty'],
          }),
        ]);
        const productWithUnit = { iprod: product.iprod, idesc: product.idesc, unit };
        return { ...returnItem, product: productWithUnit, bill };
      }),
    );

    const result = {
      ...returnResponse,
      customer: customer,
      customer_branch: customerBranch,
      warehouse: warehouse,
      items: itemsWithProduct,
    };

    return result;
  }

  async getReturnItems(returnNo: string, queryRunner?: QueryRunner) {
    const [returnItems] = await Promise.all([
      queryRunner
        ? queryRunner.manager.find(RtDetailEntity, {
            where: { rtno: returnNo },
          })
        : this.myposConnection.manager.find(RtDetailEntity, {
            where: { rtno: returnNo },
          }),
    ]);

    const itemsWithProduct = await Promise.all(
      returnItems.map(async (returnItem) => {
        const [product, unit] = await Promise.all([
          this.productsService.getProductWithBarcode(returnItem.iprod),
          this.productsService.getProductUnit(returnItem.untcode),
        ]);
        const productWithUnit = { iprod: product.iprod, idesc: product.idesc, unit };
        return { ...returnItem, product: productWithUnit };
      }),
    );

    const result = itemsWithProduct;

    return result;
  }

  async getAllSameBlOrderReturn(rtsono: string, status = 'U') {
    return this.rtHeaderRepository.findOne({
      relations: ['items'],
      where: { rtsono: rtsono, rtstatus: status, rth_link: status },
    });
  }

  async getAllDetailOrderReturn(orderReturnHeaderId: number) {
    return this.rtDetailRepository.find({
      where: { rth_pid: orderReturnHeaderId },
    });
  }

  async getOneDetailOrderReturn(orderReturnDetailId: number) {
    return this.rtDetailRepository.find({
      where: { rth_pid: orderReturnDetailId },
    });
  }

  async getCurrentRtQty(sono: string, barcode: string) {
    const sumQtyInOrder = await this.rtDetailRepository
      .createQueryBuilder('rtd')
      .select('SUM(rtd.rtqty)', 'sum_qty')
      .leftJoin('rt_header', 'rth', 'rth.rth_pid = rtd.rth_pid')
      .where('rth.rtsono = :rtsono', { rtsono: sono })
      .andWhere('rtd.iprod = :barcode', { barcode: barcode })
      .andWhere('rtd.rtdstatus = :status', { status: 'U' })
      .andWhere('rtd.rtd_link = :status_link', { status_link: 'U' })
      .getRawOne();

    this.logger.log('sum_qty');
    this.logger.log({ ...sumQtyInOrder });

    return sumQtyInOrder.sum_qty;
  }

  async getCurrentRtQtyWithQueryRunner(queryRunner: QueryRunner, sono: string, barcode: string) {
    const sumQtyInOrder = await queryRunner.manager
      .createQueryBuilder(RtDetailEntity, 'rtd')
      .select('SUM(rtd.rtqty)', 'sum_qty')
      .leftJoin('rt_header', 'rth', 'rth.rtno = rtd.rtno')
      .where('rth.rtsono = :rtsono', { rtsono: sono })
      .andWhere('rtd.iprod = :barcode', { barcode: barcode })
      // .andWhere('rtd.rtlinetype = :line_type', { line_type: 'R' })
      .andWhere('rtd.rtd_link = :status_link', { status_link: 'U' })
      .getRawOne();

    this.logger.log('sum_qty');
    this.logger.log({ ...sumQtyInOrder });

    return sumQtyInOrder?.sum_qty || 0;
  }

  async updateReturn(returnNo: string, updateReturnDto: UpdateReturnDto) {
    this.logger.log('--> start process <-- Update Return ' + returnNo, { ...updateReturnDto });
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [order] = await Promise.all([
        await queryRunner.manager.findOne(RtHeaderEntity, {
          where: { rtno: returnNo },
        }),
      ]);

      if (!order) {
        throw new ForbiddenException(`Update Return ${returnNo} Something wrong`);
      }

      const params: Partial<RtHeaderEntity> = {};
      if (updateReturnDto.remark) {
        params.rtremark = updateReturnDto.remark;
      }

      await queryRunner.manager.update(RtHeaderEntity, { rtno: returnNo }, params);

      const result = await this.getReturnWithItems(returnNo, queryRunner);

      const response = { ...result };

      await queryRunner.commitTransaction();
      return response;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();
      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 403) {
        throw new ForbiddenException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      await queryRunner.release();
      this.logger.log('--> end process <-- Update Return ' + returnNo);
    }
  }

  async updateReturnItem(
    returnNo: string,
    barcode: string,
    updateReturnItemDto: UpdateReturnItemDto,
  ) {
    this.logger.log(
      '--> start process <-- Update Return order ' + returnNo + ' barcode ' + barcode,
      { ...updateReturnItemDto },
    );

    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [item] = await Promise.all([
        await queryRunner.manager.findOne(RtDetailEntity, {
          where: { rtno: returnNo, iprod: barcode },
        }),
      ]);

      if (!item) {
        throw new ForbiddenException(`Update Return ${returnNo} with ${barcode} Some thing wrong`);
      }

      if (updateReturnItemDto?.return_qty) {
        await this.updateReturnQtyToItem(
          returnNo,
          barcode,
          updateReturnItemDto?.return_qty,
          queryRunner,
        );
      }

      if (updateReturnItemDto?.reason_code) {
        await this.updateReasonToItem(
          returnNo,
          barcode,
          updateReturnItemDto?.reason_code,
          queryRunner,
        );
      }

      await this.updateSummaryAmountToReturn(returnNo, queryRunner);

      const responseItem = await queryRunner.manager.findOne(RtDetailEntity, {
        where: { rtno: returnNo, iprod: barcode },
      });

      const response = {
        ...responseItem,
      };
      await queryRunner.commitTransaction();
      return response;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();
      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 403) {
        throw new ForbiddenException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      await queryRunner.release();
      this.logger.log(
        '--> end process <-- Update Return order ' + returnNo + ' barcode ' + barcode,
      );
    }
  }

  async cancelReturn(returnNo: string) {
    this.logger.log('--> start process <-- Cancel Return ' + returnNo);
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [order] = await Promise.all([
        await queryRunner.manager.findOne(RtHeaderEntity, {
          where: { rtno: returnNo },
          select: ['rtno'],
        }),
      ]);

      if (!order) {
        throw new ForbiddenException(`Update Return ${returnNo} Something wrong`);
      }

      const params: Partial<RtHeaderEntity> = {};
      params.rtstatus = 'C';
      params.rth_link = 'U';

      await queryRunner.manager.update(RtHeaderEntity, { rtno: returnNo }, params);

      const result = await this.getReturnWithItems(returnNo, queryRunner);

      const response = { ...result };

      await queryRunner.commitTransaction();
      return response;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();
      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 403) {
        throw new ForbiddenException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      await queryRunner.release();
      this.logger.log('--> end process <-- Cancel Return ' + returnNo);
    }
  }

  async completedReturn(returnNo: string) {
    this.logger.log('--> start process <-- Completed Return ' + returnNo);
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [order] = await Promise.all([
        queryRunner.manager.findOne(RtHeaderEntity, {
          where: { rtno: returnNo },
          select: ['rtno', 'cstcode'],
        }),
      ]);

      if (!order) {
        throw new ForbiddenException(`Update Return ${returnNo} Something wrong`);
      }

      // Customer to rebalanced score
      const customerCode = order.cstcode;

      if (!customerCode) {
        throw new ForbiddenException(`Customer of ${returnNo} wrong`);
      }

      const params: Partial<RtHeaderEntity> = {};
      params.rtstatus = 'U';
      params.rth_link = 'U';

      await queryRunner.manager.update(RtHeaderEntity, { rtno: returnNo }, params);

      const paramsOrderReturnItem: Partial<RtDetailEntity> = { rtd_link: 'U' };
      await queryRunner.manager.update(RtDetailEntity, { rtno: returnNo }, paramsOrderReturnItem);

      // Update sum return qty to order
      // ต้องใช้ rtlinetype จาก sono เดิม ก่อน update
      await this.updateReturnQtyToOrder(returnNo, queryRunner);

      const paramsOrderReturnItemLine: Partial<RtDetailEntity> = { rtlinetype: 'R', rtd_link: 'U' };
      await queryRunner.manager.update(
        RtDetailEntity,
        { rtno: returnNo },
        paramsOrderReturnItemLine,
      );

      await this.customerScoresService.returnCustomerScore(returnNo, customerCode, queryRunner);

      const result = await this.getReturnWithItems(returnNo, queryRunner);

      const response = result;

      await queryRunner.commitTransaction();
      return response;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();
      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 403) {
        throw new ForbiddenException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      await queryRunner.release();
      this.logger.log('--> end process <-- Completed Return ' + returnNo);
    }
  }

  async getAllReasons() {
    return this.rtReasonRepository.find();
  }

  private calculateQtyAndAmount(
    orderReturnDetail: RtDetailEntity,
    updateRtDetailDto: RtDetailEntity,
  ) {
    const { rtqty } = updateRtDetailDto;

    if (!rtqty) {
      return updateRtDetailDto;
    }
    const { rtpricunit, untconv } = orderReturnDetail;

    const rtlineamt = parseFloat(rtqty) * parseFloat(rtpricunit);
    const qty = parseFloat(rtqty) * parseFloat(untconv);

    return {
      ...orderReturnDetail,
      ...updateRtDetailDto,
      rtlineamt: NumberUtils.numberFormat2digit(rtlineamt),
      qty: NumberUtils.numberFormat2digit(qty),
    };
  }

  async updateSummaryAmountToReturn(returnNo: string, queryRunner?: QueryRunner) {
    const params: Partial<RtHeaderEntity> = {};

    const [order, items] = await Promise.all([
      queryRunner
        ? queryRunner.manager.findOne(RtHeaderEntity, {
            where: { rtno: returnNo },
            select: ['rtsoamount_org', 'rtsono'],
          })
        : this.myposConnection.manager.findOne(RtHeaderEntity, {
            where: { rtno: returnNo },
            select: ['rtsoamount_org', 'rtsono'],
          }),
      queryRunner
        ? queryRunner.manager.find(RtDetailEntity, {
            where: { rtno: returnNo, rtlinetype: Not('C'), rtdstatus: Not('C') },
          })
        : this.myposConnection.manager.find(RtDetailEntity, {
            where: { rtno: returnNo, rtlinetype: Not('C'), rtdstatus: Not('C') },
          }),
    ]);

    const orderSale = queryRunner
      ? await queryRunner.manager.findOne(BlHeaderEntity, {
          where: { sono: order.rtsono },
          select: ['soamount', 'sodisc'],
        })
      : await this.myposConnection.manager.findOne(BlHeaderEntity, {
          where: { sono: order.rtsono },
          select: ['soamount', 'sodisc'],
        });

    // -- รวมเงินค่าสินค้า (A)
    const returnAmount = Math.round(
      items.reduce((sum, returnItem) => {
        const lineAmount = parseFloat(returnItem.rtlineamt); // rtlineamt
        return sum + lineAmount;
      }, 0.0),
    );
    params.rtamount = NumberHelper.numberFormat2digit(returnAmount);

    // -- มูลค่าส่วนลด (ต้องเทียบสัดส่วนจาก Invoice เดิม) (B)
    // (20/390) * 270
    const returnDiscount = Math.round(
      (parseFloat(orderSale.sodisc) / parseFloat(orderSale.soamount)) * returnAmount,
    );
    params.rtdisc = NumberHelper.numberFormat2digit(returnDiscount) || '0.00';

    // -- ยอดหลังหักส่วนลด (C = A - B)
    const returnAmountAfterDiscount = Math.round(returnAmount - returnDiscount);
    params.rtafterdisc = NumberHelper.numberFormat2digit(returnAmountAfterDiscount);

    // -- มูลค่าสินค้าตามใบกำกับภาษีเดิม (D)
    params.rtsoamount_org = order.rtsoamount_org;

    // 	-- ภาษีมูลค่าเพิ่ม VAT (E = (7.00 * C)/107.00))
    const tax = Math.round((7.0 * returnAmountAfterDiscount) / 107.0);
    // 	-- ผลต่าง (มูลค่าสินค้า) (F = C - E)
    const productAmount = returnAmountAfterDiscount - tax;
    params.rtprodamt = NumberHelper.numberFormat2digit(productAmount);

    params.rttax = NumberHelper.numberFormat2digit(tax);

    // -- มูลค่าสินค้าที่ถูกต้อง (G = D - F)
    params.rtsoamount_act = NumberHelper.numberFormat2digit(
      Math.round(parseFloat(order.rtsoamount_org) - productAmount),
    );

    // 	-- จำนวนเงินรวมทั้งสิ้น (H = E + F)
    const netAmount = Math.round(tax + productAmount);
    params.rtnetamt = NumberHelper.numberFormat2digit(netAmount);

    // -- จำนวนต้นทุนรับคืน
    const totalCost = items.reduce((sum, returnItem) => {
      const cost = parseFloat(returnItem.rtcstunit) * parseFloat(returnItem.rtqty);
      return sum + cost;
    }, 0.0);

    params.rttotcost = NumberHelper.numberFormat2digit(totalCost);

    queryRunner
      ? await queryRunner.manager.update(RtHeaderEntity, { rtno: returnNo }, params)
      : await this.myposConnection.manager.update(RtHeaderEntity, { rtno: returnNo }, params);
  }

  async updateReturnQtyToItem(
    returnNo: string,
    barcode: string,
    returnQty: string,
    queryRunner?: QueryRunner,
  ) {
    const params: Partial<RtDetailEntity> = {};
    if (!returnNo || !barcode || !returnQty) {
      throw new ForbiddenException(
        `Update ${returnNo} ${barcode} return qty ${returnQty} has wrong`,
      );
    }

    const item = queryRunner
      ? await queryRunner.manager.findOne(RtDetailEntity, {
          where: { rtno: returnNo, iprod: barcode },
        })
      : await this.myposConnection.manager.findOne(RtDetailEntity, {
          where: { rtno: returnNo, iprod: barcode },
        });

    if (!item) {
      throw new ForbiddenException(
        `Update ${returnNo} ${barcode} return qty ${returnQty} has wrong`,
      );
    }

    params.rtqty = NumberHelper.numberFormat2digit(parseFloat(returnQty)); // จำนวนรับคืน ตามหน่วยขาย

    // ?FIXME: คิดส่วนลด
    // params.rtpricdisc ส่วนลด/หน่วยขาย (ส่วนลดเป็นบาท)

    const lineAmount = this.sumReturnItemAmount(item, parseFloat(returnQty));
    params.rtlineamt = NumberHelper.numberFormat2digit(lineAmount);

    const qty = this.sumReturnItemQty(item, parseFloat(returnQty));
    params.qty = NumberHelper.numberFormat2digit(qty);

    queryRunner
      ? await queryRunner.manager.update(RtDetailEntity, { rtno: returnNo, iprod: barcode }, params)
      : await this.myposConnection.manager.update(
          RtDetailEntity,
          { rtno: returnNo, iprod: barcode },
          params,
        );
  }

  async updateReturnQtyToOrder(returnNo: string, queryRunner?: QueryRunner) {
    if (!queryRunner) {
      throw new Error(`QueryRunner must be`);
    }
    const [orderReturn, returnItems] = await Promise.all([
      queryRunner.manager.findOne(RtHeaderEntity, {
        where: {
          rtno: returnNo,
        },
        select: ['rtsono'],
      }),
      queryRunner.manager.find(RtDetailEntity, {
        where: { rtno: returnNo },
        select: ['rtno', 'iprod', 'rtlinetype', 'untcode', 'untconv'],
      }),
    ]);

    // Update return qty to order
    await Promise.all(
      returnItems.map(async (item) => {
        const [orderItem, sumReturnQty] = await Promise.all([
          queryRunner.manager.findOne(BlDetailEntity, {
            where: {
              iprod: item.iprod,
              sono: orderReturn.rtsono,
              untcode: item.untcode,
              solinetype: item.rtlinetype,
            },
            select: ['sono', 'iprod', 'solinetype', 'untcode'],
          }),
          this.getCurrentRtQtyWithQueryRunner(queryRunner, orderReturn.rtsono, item.iprod),
        ]);

        const returnQty = sumReturnQty;
        this.logger.log(`Update ${orderReturn.rtsono} item ${item.iprod} return qty ${returnQty}`);
        await queryRunner.manager.update(
          BlDetailEntity,
          {
            iprod: item.iprod,
            sono: orderReturn.rtsono,
            untcode: item.untcode,
            solinetype: item.rtlinetype,
          },
          {
            retqty: returnQty,
            soretflag: 'Y',
          },
        );
      }),
    );
  }

  async updateReasonToItem(
    returnNo: string,
    barcode: string,
    reason: string,
    queryRunner?: QueryRunner,
  ) {
    const params: Partial<RtDetailEntity> = {};
    if (!returnNo || !barcode || !reason) {
      throw new ForbiddenException(`Update ${returnNo} ${barcode} reason ${reason} has wrong`);
    }

    const item = queryRunner
      ? await queryRunner.manager.findOne(RtDetailEntity, {
          where: { rtno: returnNo, iprod: barcode },
        })
      : await this.myposConnection.manager.findOne(RtDetailEntity, {
          where: { rtno: returnNo, iprod: barcode },
        });

    if (!item) {
      throw new ForbiddenException(`Update ${returnNo} ${barcode} reason ${reason} has wrong`);
    }

    params.rtrcode = reason;

    queryRunner
      ? await queryRunner.manager.update(RtDetailEntity, { rtno: returnNo, iprod: barcode }, params)
      : await this.myposConnection.manager.update(
          RtDetailEntity,
          { rtno: returnNo, iprod: barcode },
          params,
        );
  }

  async getOrderReturnRunningNo() {
    return this.myposConnection.query('CALL usp_document_running_rt()');
  }

  sumReturnItemAmountFromOrderItem(orderItem: BlDetailEntity, rtqty = 1.0) {
    // rtlineamt = (rtqty * bl_detail.sopricunit) - (rtqty * bl_detail.sopricdisc)
    const productPrice = parseFloat(orderItem.sopricunit);
    const productDiscount = parseFloat(orderItem.sopricdisc);
    const sumProductPrice = rtqty * productPrice;
    const sumProductDiscount = rtqty * productDiscount;
    const lineAmount = sumProductPrice - sumProductDiscount;
    return Math.round(lineAmount);
  }

  sumReturnItemAmount(returnItem: RtDetailEntity, rtqty = 1.0) {
    // rtlineamt = (rtqty * rt_detail.rtpricdisc) - (rtqty * rt_detail.rtpricdisc)
    const productPrice = parseFloat(returnItem.rtpricdisc);
    const productDiscount = parseFloat(returnItem.rtpricdisc);
    const sumProductPrice = rtqty * productPrice;
    const sumProductDiscount = rtqty * productDiscount;
    const lineAmount = sumProductPrice - sumProductDiscount;
    return Math.round(lineAmount);
  }

  sumReturnItemQty(returnItem: RtDetailEntity, rtqty = 1.0) {
    // qty = (rtqty * rt_detail.untconv)
    const itemQty = rtqty * parseFloat(returnItem.untconv);
    return Math.round(itemQty);
  }

  // sumReturnItemAmount(returnItem: RtDetailEntity, rtqty = 1.0) {
  //   // rtlineamt = ((bl_detail.sopricunit - bl_detail.sopricdisc) / bl_detail.soqty)  * rtqty
  //   const productPrice = parseFloat(returnItem.rtpricdisc);
  //   const itemDiscount = parseFloat(returnItem.rtpricdisc);
  //   // const saleQty = parseFloat(returnItem.soqty);
  //   const lineAmount = ((productPrice - itemDiscount) / saleQty) * rtqty;
  // }

  // sumReturnLineAmounts(returnItems: BlDetailEntity[], rtqty = 1.0) {
  //   // rtlineamt = ((bl_detail.sopricunit - bl_detail.sopricdisc) / bl_detail.soqty)  * rtqty
  //   const productPrice = parseFloat(orderItem.sopricunit);
  //   const itemDiscount = parseFloat(orderItem.sopricdisc);
  //   const saleQty = parseFloat(orderItem.soqty);
  //   const lineAmount = ((productPrice - itemDiscount) / saleQty) * rtqty;
  // }
}
