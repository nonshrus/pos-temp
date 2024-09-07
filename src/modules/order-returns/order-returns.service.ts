import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Connection, Not, QueryRunner } from 'typeorm';
import { RtHeaderRepository } from './repositories/rt-header.repository';
import { RtDetailRepository } from './repositories/rt-detail.repository';
import { RtHeaderEntity } from './entities/rt-header.entity';
import { RtDetailEntity } from './entities/rt-detail.entity';
import { RtReasonRepository } from './repositories/rt-reason.repository';
import NumberUtils from '../../utils/number';
import { BlDetailEntity } from '../bills/entities/bl-detail.entity';
import { GetAllOrderReturnQuery } from './dto/get-all-order-return-query';
import { DateHelper } from '../../helpers/date.helper';
import { NumberHelper } from '../../helpers/number.helper';
import { UpdateReturnItemDto } from './dto/update-return-item.dto';
import { UpdateReturnDto } from './dto';
import { WarehouseEntity } from '../warehouses/entities/warehouse.entity';
import { ProductsService } from '../products/products.service';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { CustomerBranchEntity, CustomerEntity } from '../customers/entities';
import { CustomerScoresService } from '../customers/customer-scores.service';
import { RunningService } from '../running/running.service';
import { BlDetailHistoryEntity } from '../order-sales/entities/bld-acc.entity';
import { BlHeaderHistoryEntity } from '../order-sales/entities/blh-acc.entity';
import { RtDetailHistoryEntity } from './entities/rtd-acc.entity';
import { RtVerifyOtpRepository } from './repositories/rt-verify-otp.repository';
import {
  CreateReturnVerifyOtpDto,
  GetReturnVerifyOtpDto,
} from './dto/create-return-verify-otp.dto';
import { getDateDDMMYYYYTZAsiaBangkok, getDateTimeTZAsiaBangkok } from 'src/utils/date';
import { NotifyService } from '../notify/notify.service';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class OrderReturnsService {
  private logger = new Logger(OrderReturnsService.name);

  constructor(
    private myposConnection: Connection,
    private rtHeaderRepository: RtHeaderRepository,
    private rtDetailRepository: RtDetailRepository,
    private rtReasonRepository: RtReasonRepository,
    private rtVerifyOtpRepository: RtVerifyOtpRepository,
    private readonly productsService: ProductsService,
    private readonly customerScoresService: CustomerScoresService,
    private readonly notifyService: NotifyService,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly runningService: RunningService
  ) {
    this.httpService.axiosRef.defaults.baseURL = this.configService.get('POS_SERVICE_URL');
  }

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
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;

    const [returnResponse, returnItems] = await Promise.all([
      queryBuilder.findOne(RtHeaderEntity, {
        where: { rtno: returnNo },
      }),
      queryBuilder.find(RtDetailEntity, {
        where: { rtno: returnNo },
      }),
    ]);

    if (!returnResponse) {
      throw new ForbiddenException(`Return Not found ${returnNo}`);
    }

    const [warehouse, customer, customerBranch] = await Promise.all([
      queryBuilder.findOne(WarehouseEntity, {
        where: { wmwhs: returnResponse?.rttowhs },
        relations: ['tambon', 'amphur', 'province'],
      }),
      queryBuilder.findOne(CustomerEntity, {
        where: { cstcode: returnResponse?.cstcode },
        select: ['cstcode', 'cstname', 'csttype'],
        relations: ['title'],
      }),
      queryBuilder.findOne(CustomerBranchEntity, {
        where: { cstcode: returnResponse?.cstcode, cstbcode: returnResponse?.cstbcode },
        select: ['cstcode', 'cstbcode', 'cstbname'],
      }),
    ]);

    const itemsWithProduct = await Promise.all(
      returnItems.map(async (returnItem) => {
        const [product, unit, bill, historyBill] = await Promise.all([
          this.productsService.getProductWithBarcode(returnItem.iprod),
          this.productsService.getProductUnit(returnItem.untcode),
          queryBuilder.findOne(BlDetailEntity, {
            where: {
              sono: returnResponse?.rtsono,
              soserlno: returnItem.rtserlno,
              solinetype: Not('C'),
            },
            select: ['sono', 'soqty', 'retqty'],
          }),
          queryBuilder.findOne(BlDetailHistoryEntity, {
            where: {
              sono: returnResponse?.rtsono,
              soserlno: returnItem.rtserlno,
              solinetype: Not('C'),
            },
            select: ['sono', 'soqty', 'retqty'],
          }),
        ]);
        const productWithUnit = { iprod: product.iprod, idesc: product.idesc, unit };
        return { ...returnItem, product: productWithUnit, bill: bill ?? historyBill };
      })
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
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const [returnOrder, returnItems] = await Promise.all([
      queryBuilder.findOne(RtHeaderEntity, {
        where: { rtno: returnNo },
        select: ['rtsono'],
      }),
      queryBuilder.find(RtDetailEntity, {
        where: { rtno: returnNo },
      }),
    ]);

    const itemsWithProduct = await Promise.all(
      returnItems.map(async (returnItem) => {
        const [product, unit] = await Promise.all([
          this.productsService.getProductWithBarcode(returnItem.iprod),
          this.productsService.getProductUnit(returnItem.untcode),
          queryBuilder.findOne(BlDetailEntity, {
            where: {
              sono: returnOrder?.rtsono,
              soserlno: returnItem.rtserlno,
              solinetype: Not('C'),
            },
            select: ['sono', 'soqty', 'retqty'],
          }),
        ]);
        const productWithUnit = { iprod: product.iprod, idesc: product.idesc, unit };
        return { ...returnItem, product: productWithUnit };
      })
    );

    const result = itemsWithProduct;

    return result;
  }

  async getReturnItem(returnNo: string, seqNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const returnItem = await queryBuilder.findOne(RtDetailEntity, {
      where: { rtno: returnNo, rtserlno: seqNo },
    });

    const [product, unit] = await Promise.all([
      this.productsService.getProductWithBarcode(returnItem.iprod),
      this.productsService.getProductUnit(returnItem.untcode),
    ]);
    const productWithUnit = { iprod: product.iprod, idesc: product.idesc, unit };
    return { ...returnItem, product: productWithUnit };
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

  async getAmountAndDiscountFromBill(orderNo: string, queryRunner: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const orderSale = await queryBuilder.findOne(BlHeaderEntity, {
      where: { sono: orderNo },
      select: ['soamount', 'sodisc'],
    });

    if (!orderSale) {
      const orderSale = await queryBuilder.findOne(BlHeaderHistoryEntity, {
        where: { sono: orderNo },
        select: ['soamount', 'sodisc'],
      });

      if (!orderSale) return null;
      return orderSale;
    }

    return orderSale;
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

  async getBeforeRtQtyWithQueryRunner(
    sono: string,
    barcode: string,
    seqNo: string,
    returnNo: string,
    queryRunner: QueryRunner
  ) {
    const sumQtyInOrderHistory = await queryRunner.manager
      .createQueryBuilder(RtDetailHistoryEntity, 'rtd')
      .select('SUM(rtd.rtqty)', 'sum_qty')
      .leftJoin('rth_acc', 'rth', 'rth.rtno = rtd.rtno')
      .where('rth.rtno != :rtno', { rtno: returnNo })
      .andWhere('rth.rtsono = :rtsono', { rtsono: sono })
      .andWhere('rtd.iprod = :barcode', { barcode: barcode })
      .andWhere('rtd.rtserlno = :seqNo', { seqNo: seqNo })
      // .andWhere('rtd.rtlinetype = :line_type', { line_type: 'R' })
      .andWhere('rtd.rtd_link = :status_link', { status_link: 'U' })
      .getRawOne();

    let sumQty = sumQtyInOrderHistory?.sum_qty || 0;
    this.logger.log('sum_qty sumQtyInOrderHistory');
    this.logger.log({ ...sumQtyInOrderHistory });
    if (sumQty > 0) {
      return sumQty;
    }

    const sumQtyInOrder = await queryRunner.manager
      .createQueryBuilder(RtDetailEntity, 'rtd')
      .select('SUM(rtd.rtqty)', 'sum_qty')
      .leftJoin('rt_header', 'rth', 'rth.rtno = rtd.rtno')
      .where('rth.rtno != :rtno', { rtno: returnNo })
      .andWhere('rth.rtsono = :rtsono', { rtsono: sono })
      .andWhere('rtd.iprod = :barcode', { barcode: barcode })
      .andWhere('rtd.rtserlno = :seqNo', { seqNo: seqNo })
      // .andWhere('rtd.rtlinetype = :line_type', { line_type: 'R' })
      .andWhere('rtd.rtd_link = :status_link', { status_link: 'U' })
      .getRawOne();

    sumQty = sumQtyInOrder?.sum_qty || 0;

    this.logger.log('sum_qty');
    this.logger.log({ ...sumQtyInOrder });

    if (sumQty > 0) {
      return sumQty;
    }

    return sumQty;

    // return sumQtyInOrderHistory?.sum_qty || 0;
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
    seqNo: string,
    updateReturnItemDto: UpdateReturnItemDto
  ) {
    this.logger.log('--> Start process <-- Update Return order ' + returnNo + ' seq no ' + seqNo, {
      ...updateReturnItemDto,
    });

    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [item] = await Promise.all([
        await queryRunner.manager.findOne(RtDetailEntity, {
          where: { rtno: returnNo, rtserlno: seqNo },
        }),
      ]);

      if (!item) {
        throw new ForbiddenException(`Update Return ${returnNo} with ${seqNo} Some thing wrong`);
      }

      if (updateReturnItemDto?.return_qty) {
        await this.updateReturnQtyToItem(
          returnNo,
          seqNo,
          updateReturnItemDto?.return_qty,
          queryRunner
        );
      }

      if (updateReturnItemDto?.reason_code) {
        await this.updateReasonToItem(
          returnNo,
          seqNo,
          updateReturnItemDto?.reason_code,
          queryRunner
        );
      }

      await this.updateSummaryAmountToReturn(returnNo, queryRunner);

      const responseItem = await this.getReturnItem(returnNo, seqNo, queryRunner);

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
      this.logger.log('--> end process <-- Update Return order ' + returnNo + ' seqNo ' + seqNo);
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

      // qty check link = U
      // const paramsOrderReturnItem: Partial<RtDetailEntity> = { rtd_link: 'U' };
      // await queryRunner.manager.update(RtDetailEntity, { rtno: returnNo }, paramsOrderReturnItem);

      // Update sum return qty to order
      // ต้องใช้ rtlinetype จาก sono เดิม ก่อน update
      await this.updateReturnQtyToOrder(returnNo, queryRunner);

      const paramsOrderReturnItemLine: Partial<RtDetailEntity> = { rtlinetype: 'R', rtd_link: 'U' };
      await queryRunner.manager.update(
        RtDetailEntity,
        { rtno: returnNo },
        paramsOrderReturnItemLine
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
    updateRtDetailDto: RtDetailEntity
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
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;

    const params: Partial<RtHeaderEntity> = {};

    const [order, items] = await Promise.all([
      queryBuilder.findOne(RtHeaderEntity, {
        where: { rtno: returnNo },
        select: ['rtsoamount_org', 'rtsono'],
      }),
      queryBuilder.find(RtDetailEntity, {
        where: { rtno: returnNo, rtlinetype: Not('C'), rtdstatus: Not('C') },
      }),
    ]);

    const saleNo = order.rtsono;
    const orderSale = await this.getAmountAndDiscountFromBill(saleNo, queryRunner);

    // -- รวมเงินค่าสินค้า (A)
    const returnAmount = Math.round(
      items.reduce((sum, returnItem) => {
        const lineAmount = parseFloat(returnItem.rtlineamt); // rtlineamt
        return sum + lineAmount;
      }, 0.0)
    );
    params.rtamount = NumberHelper.numberFormat2digit(returnAmount);

    // -- มูลค่าส่วนลด (ต้องเทียบสัดส่วนจาก Invoice เดิม) (B)
    // (20/390) * 270
    const returnDiscount = this.sumReturnDiscountByOrder(orderSale, returnAmount);
    params.rtdisc = NumberHelper.numberFormat2digit(returnDiscount) || '0.00';

    // -- ยอดหลังหักส่วนลด (C = A - B)
    const returnAmountAfterDiscount = Math.round(returnAmount - returnDiscount);
    params.rtafterdisc = NumberHelper.numberFormat2digit(returnAmountAfterDiscount);

    // -- มูลค่าสินค้าตามใบกำกับภาษีเดิม (D)
    params.rtsoamount_org = order.rtsoamount_org;

    // 	-- ภาษีมูลค่าเพิ่ม VAT (E = (7.00 * C)/107.00))
    // TODO: change to function vat include tex
    const tax = Math.round((7.0 * returnAmountAfterDiscount) / 107.0);
    // 	-- ผลต่าง (มูลค่าสินค้า) (F = C - E)
    const productAmount = returnAmountAfterDiscount - tax;
    params.rtprodamt = NumberHelper.numberFormat2digit(productAmount);

    params.rttax = NumberHelper.numberFormat2digit(tax);

    // -- มูลค่าสินค้าที่ถูกต้อง (G = D - F)
    params.rtsoamount_act = NumberHelper.numberFormat2digit(
      Math.round(parseFloat(order.rtsoamount_org) - productAmount)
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

    await queryBuilder.update(RtHeaderEntity, { rtno: returnNo }, params);
  }

  async updateReturnQtyToItem(
    returnNo: string,
    seqNo: string,
    returnQty: string,
    queryRunner?: QueryRunner
  ) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const params: Partial<RtDetailEntity> = {};
    if (!returnNo || !seqNo || !returnQty) {
      throw new ForbiddenException(`Update ${returnNo} ${seqNo} return qty ${returnQty} has wrong`);
    }

    const item = await queryBuilder.findOne(RtDetailEntity, {
      where: { rtno: returnNo, rtserlno: seqNo },
    });

    if (!item) {
      throw new ForbiddenException(`Update ${returnNo} ${seqNo} return qty ${returnQty} has wrong`);
    }

    params.rtqty = NumberHelper.numberFormat2digit(parseFloat(returnQty)); // จำนวนรับคืน ตามหน่วยขาย

    // ?FIXME: คิดส่วนลด
    // params.rtpricdisc ส่วนลด/หน่วยขาย (ส่วนลดเป็นบาท)

    const lineAmount = this.sumReturnItemAmount(item, parseFloat(returnQty));
    params.rtlineamt = NumberHelper.numberFormat2digit(lineAmount);

    const qty = this.sumReturnItemQty(item, parseFloat(returnQty));
    params.qty = NumberHelper.numberFormat2digit(qty);

    await queryBuilder.update(RtDetailEntity, { rtno: returnNo, rtserlno: seqNo }, params);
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
        select: ['rtno', 'iprod', 'rtserlno', 'rtlinetype', 'untcode', 'untconv', 'rtqty'],
      }),
    ]);

    // Update return qty to order
    await Promise.all(
      returnItems.map(async (item) => {
        const [orderItem, sumReturnQty] = await Promise.all([
          queryRunner.manager.findOne(BlDetailEntity, {
            where: {
              iprod: item.iprod,
              soserlno: item.rtserlno,
              sono: orderReturn.rtsono,
              untcode: item.untcode,
              solinetype: item.rtlinetype,
            },
            select: ['sono', 'iprod', 'soserlno', 'solinetype', 'untcode'],
          }),
          this.getBeforeRtQtyWithQueryRunner(
            orderReturn.rtsono,
            item.iprod,
            item.rtserlno,
            returnNo,
            queryRunner
          ),
        ]);
        const returnQty = parseFloat(sumReturnQty) + parseFloat(item.rtqty);
        this.logger.log(`Update ${orderReturn.rtsono} item ${item.iprod} return qty ${returnQty}`);
        const orderUpdated = await queryRunner.manager.update(
          BlDetailEntity,
          {
            iprod: item.iprod,
            soserlno: item.rtserlno,
            sono: orderReturn.rtsono,
            untcode: item.untcode,
            solinetype: item.rtlinetype,
          },
          {
            retqty: NumberHelper.numberFormat2digit(returnQty) || '0.00',
            soretflag: 'Y',
          }
        );

        if (orderUpdated.affected < 1) {
          await queryRunner.manager.update(
            BlDetailHistoryEntity,
            {
              iprod: item.iprod,
              soserlno: item.rtserlno,
              sono: orderReturn.rtsono,
              untcode: item.untcode,
              solinetype: item.rtlinetype,
            },
            {
              retqty: NumberHelper.numberFormat2digit(returnQty) || '0.00',
              soretflag: 'Y',
            }
          );
        }
      })
    );
  }

  async updateReasonToItem(
    returnNo: string,
    seqNo: string,
    reason: string,
    queryRunner?: QueryRunner
  ) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const params: Partial<RtDetailEntity> = {};
    if (!returnNo || !seqNo || !reason) {
      throw new ForbiddenException(`Update ${returnNo} ${seqNo} reason ${reason} has wrong`);
    }

    const item = await queryBuilder.findOne(RtDetailEntity, {
      where: { rtno: returnNo, rtserlno: seqNo },
    });

    if (!item) {
      throw new ForbiddenException(`Update ${returnNo} ${seqNo} reason ${reason} has wrong`);
    }

    params.rtrcode = reason;

    await queryBuilder.update(RtDetailEntity, { rtno: returnNo, rtserlno: seqNo }, params);
  }

  async getOrderReturnRunningNo() {
    return this.myposConnection.query('CALL usp_document_running_rt()');
  }

  sumReturnItemAmountByOrderItem(orderItem: BlDetailEntity, rtqty = 1.0) {
    // rtlineamt = (rtqty * bl_detail.sopricunit) - (rtqty * bl_detail.sopricdisc)
    const productPrice = parseFloat(orderItem.sopricunit);
    const productDiscount = parseFloat(orderItem.sopricdisc);
    const sumProductPrice = rtqty * productPrice;
    const sumProductDiscount = rtqty * productDiscount;
    const lineAmount = sumProductPrice - sumProductDiscount;
    return Math.round(lineAmount);
  }

  sumReturnDiscountByOrder(order: Partial<BlHeaderEntity>, returnAmount: number) {
    const discount = (parseFloat(order.sodisc) / parseFloat(order.soamount)) * returnAmount;
    return Math.round(discount);
  }

  sumReturnItemAmount(returnItem: RtDetailEntity, rtqty = 1.0) {
    // rtlineamt = (rtqty * rt_detail.rtpricdisc) - (rtqty * rt_detail.rtpricdisc)
    const productPrice = parseFloat(returnItem.rtpricunit);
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

  async createReturnVerifyOtp(data: CreateReturnVerifyOtpDto) {
    try {
      const returnVerifyOtp = await this.rtVerifyOtpRepository.findOne({
        rtno: data.rtno,
      });
      const dateNowTH = getDateDDMMYYYYTZAsiaBangkok();
      const time = getDateTimeTZAsiaBangkok();
      const reasons = await this.getAllReasons();
      const randomOtp = Math.floor(Math.random() * 9000) + 1000;
      const response = await this.httpService.axiosRef.get(`/warehouses/${data.warehouse_code}`, {
        headers: {
          'x-trusted-source': 'internal-backend-service',
        },
      });
      let branchName = 'ไม่พบชื่อสาขา';
      if (response.data) {
        branchName = response.data.data.wmdesc;
      }
      const returnBill = await this.getReturnWithItems(data.rtno);

      let message = '';
      message += 'สาขา: ' + data.warehouse_code + ' ' + branchName;
      message += '\nผู้ทำรายการคืน: ' + data.cashier_no;
      message += '\nวันที่คืน: ' + dateNowTH;
      message += '\nบิลคืนที่: ' + data.rtno;
      message += '\nบิลขายที่: ' + returnBill.rtsono;
      message += '\nบิลขาย ณ สาขา: ' + returnBill.rtsono.substring(2, 5);
      for (let index = 0; index < returnBill.items.length; index++) {
        const product = returnBill.items[index];

        const reasonDetail = reasons.find((reason) => reason.rtrcode === product.rtrcode);
        message += '\n----';
        message += '\nสินค้า: ' + product.product.iprod + ' ' + product.product.idesc;
        message += '\nราคาต่อหน่วย: ' + product.rtpricunit;
        message += '\nจำนวน: ' + product.rtqty + ' ' + product.product.unit.untdesc;
        message += '\nเหตุผลการคืน: ' + reasonDetail.rtrdesc;
      }
      message += '\n----';
      message += '\nรหัสอนุมัติ: ' + randomOtp;

      if (returnVerifyOtp) {
        await this.rtVerifyOtpRepository.update(
          { rtno: data.rtno },
          {
            otp: randomOtp.toString(),
            updated_at: time,
          }
        );
        await this.notifyService.sendToReturnVerifyLine(message);
      } else {
        await this.rtVerifyOtpRepository.save({
          rtno: data.rtno,
          warehouse_code: data.warehouse_code,
          cashier_no: data.cashier_no,
          otp: randomOtp.toString(),
          updated_at: time,
          created_at: time,
        });
        await this.notifyService.sendToReturnVerifyLine(message);
      }
      return true;
    } catch (error) {
      console.log(error);
      throw new ForbiddenException(`Line Service Not found`);
    }
  }
  async findReturnVerifyOtpBySubmit(data: GetReturnVerifyOtpDto) {
    const discountOtp = await this.rtVerifyOtpRepository.findOne({
      rtno: data.rtno,
      otp: data.otp,
    });

    if (discountOtp) {
      return true;
    } else {
      return false;
    }
  }
}
