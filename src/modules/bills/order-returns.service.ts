import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { Connection, Like, QueryRunner } from 'typeorm';
import { BlDetailRepository } from './repositories/bl-detail.repository';
import { BlHeaderRepository } from './repositories/bl-header.repository';
import {
  getCurrentTime,
  getDateFormatYYMMDD,
  getDateTimeNowFormat,
  getDateTimeTZAsiaBangkok,
  getDateTimeTZAsiaBangkok0,
  getDateTZAsiaBangkok,
  getTimeTZAsiaBangkok,
} from 'src/utils/date';
import { RtHeaderRepository } from './repositories/rt-header.repository';
import { RtDetailRepository } from './repositories/rt-detail.repository';
import { UpdateRtDetailDto } from './dto/update-rt-detail.dto';
import { UpdateRtHeaderItemsDto } from './dto/update-rt-header-items.dto';
import { RtHeaderEntity } from './entities/rt-header.entity';
import { RtDetailEntity } from './entities/rt-detail.entity';
import { RtReasonRepository } from './repositories/rt-reason.repository';
import NumberUtils from 'src/utils/number';
import { BlDetailEntity } from './entities/bl-detail.entity';

@Injectable()
export class OrderReturnsService {
  private logger = new Logger(OrderReturnsService.name);

  constructor(
    private myposConnection: Connection,
    private rtHeaderRepository: RtHeaderRepository,
    private rtDetailRepository: RtDetailRepository,
    private rtReasonRepository: RtReasonRepository,
  ) {}

  async getAllOrderReturn(option: BaseOptionParam = { take: 100, skip: 0 }) {
    return this.rtHeaderRepository.find({
      ...option,
      order: { rtno: 'DESC' },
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

    this.logger.debug('sum_qty');
    this.logger.debug({ ...sumQtyInOrder });

    return sumQtyInOrder.sum_qty;
  }

  async getCurrentRtQtyWithQueryRunner(queryRunner: QueryRunner, sono: string, barcode: string) {
    const sumQtyInOrder = await queryRunner.manager
      .createQueryBuilder(RtDetailEntity, 'rtd')
      .select('SUM(rtd.rtqty)', 'sum_qty')
      .leftJoin('rt_header', 'rth', 'rth.rth_pid = rtd.rth_pid')
      .where('rth.rtsono = :rtsono', { rtsono: sono })
      .andWhere('rtd.iprod = :barcode', { barcode: barcode })
      .andWhere('rtd.rtlinetype = :line_type', { line_type: 'R' })
      .andWhere('rtd.rtd_link = :status_link', { status_link: 'U' })
      .getRawOne();

    this.logger.debug('sum_qty');
    this.logger.debug({ ...sumQtyInOrder });

    return sumQtyInOrder.sum_qty;
  }

  async updateOrderReturnWithTransaction(
    orderReturnId: number,
    updateRtHeaderItemsDto: UpdateRtHeaderItemsDto,
  ) {
    const { items, childs, ...orderReturnHeader } = updateRtHeaderItemsDto;
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [orderReturn, orderReturnDetails] = await Promise.all([
        this.getOneOrderReturn(orderReturnId),
        this.getAllDetailOrderReturn(orderReturnId),
      ]);

      const prepareOrderReturnDetailsFromDB = [...orderReturnDetails];

      // ยกเลิกรายการ หรือ อัพเดต  ปรับปรุงสถานะตัวลูก
      // if (orderReturnHeader.rtstatus === 'C') {
      //   prepareOrderReturnDetailsFromDB = prepareOrderReturnDetailsFromDB.map((itemFormDb) => {
      //     return { ...itemFormDb, rtdstatus: orderReturnHeader.rtstatus };
      //   });
      // }

      // จบกระบวนการอัพเข้า odoo
      // if (orderReturnHeader.rth_link === 'U') {
      //   prepareOrderReturnDetailsFromDB = prepareOrderReturnDetailsFromDB.map((itemFormDb) => {
      //     return { ...itemFormDb, rtd_link: 'U' };
      //   });
      // }

      const updateReturnDetail = prepareOrderReturnDetailsFromDB.map(async (itemFormDb) => {
        // อัพเดตของใหม่ ถ้ามี
        if (items && items.length > 0) {
          this.logger.log('have new items');
          const getItemForUpdate = items.find((i) => {
            return i.rtd_pid == itemFormDb.rtd_pid;
          });

          const { rtd_pid, rtd_link } = getItemForUpdate;

          const prepareParams = this.calculateQtyAndAmount(itemFormDb, getItemForUpdate);

          await queryRunner.manager.update(RtDetailEntity, { rtd_pid: rtd_pid }, prepareParams);

          // const rtqtyAfterUpdate = getItemForUpdate.rtqty;

          // ? อัพเดตเข้า bl_detail เฉพาะปิดกระบวนการเท่านั้น
          // if (rtd_link === 'U' || itemFormDb.rtd_link === 'U') {
          //   await this.updateOrderSaleDetailWithQueryRunner(
          //     queryRunner,
          //     itemFormDb.rth_pid,
          //     itemFormDb.iprod,
          //     rtqtyAfterUpdate,
          //   );
          // }
        } else {
          this.logger.log('not have new items');

          // อัพเดต สเตตัส
          await queryRunner.manager.update(
            RtDetailEntity,
            { rtd_pid: itemFormDb.rtd_pid },
            itemFormDb,
          );

          // const rtqtyAfterUpdate = itemFormDb.rtqty;

          // ? อัพเดตเข้า bl_detail เฉพาะปิดกระบวนการเท่านั้น
          // if (itemFormDb.rtd_link === 'U') {
          //   await this.updateOrderSaleDetailWithQueryRunner(
          //     queryRunner,
          //     itemFormDb.rth_pid,
          //     itemFormDb.iprod,
          //     rtqtyAfterUpdate,
          //   );
          // }
        }
      });

      await Promise.all(updateReturnDetail);

      const updateOrderReturn = { ...orderReturn, ...orderReturnHeader };

      const responseUpdate = await queryRunner.manager.save(RtHeaderEntity, updateOrderReturn);

      const getOrderReturnLastAfterUpdate = await queryRunner.manager.findOne(
        RtHeaderEntity,
        {
          rth_pid: responseUpdate.rth_pid,
        },
        {
          relations: [
            'items',
            'warehouse',
            'warehouse.tambon',
            'warehouse.amphur',
            'warehouse.province',
          ],
        },
      );

      await queryRunner.commitTransaction();

      return getOrderReturnLastAfterUpdate;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error);

      await queryRunner.rollbackTransaction();

      if (error.code === undefined || error.code === 404) {
        throw new NotFoundException('Id wrong');
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      this.logger.log('update order return end process');
      await queryRunner.release();
    }
  }

  async updateOrderReturnDetail(orderReturnDetailId: number, updateRtDetailDto: UpdateRtDetailDto) {
    this.logger.log(`Update ${orderReturnDetailId}`);
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const orderReturnDetail = await queryRunner.manager.findOneOrFail(RtDetailEntity, {
        where: { rtd_pid: orderReturnDetailId },
      });

      if (!orderReturnDetail) {
        throw new NotFoundException('Id wrong');
      }

      let prepareParams = { ...orderReturnDetail, ...updateRtDetailDto };

      if (updateRtDetailDto.rtqty) {
        prepareParams = this.calculateQtyAndAmount(orderReturnDetail, updateRtDetailDto);
      }

      const responseUpdate = await queryRunner.manager.save(RtDetailEntity, prepareParams);

      // ! ยกเลิก 20210914 อัพเดตขึ้น bl_detail ได้จาก ปิด order เท่านั้น
      // if (updateRtDetailDto.rtd_link === 'U') {
      //   await this.updateOrderSaleDetailWithQueryRunner(
      //     queryRunner,
      //     responseUpdate.rth_pid,
      //     orderReturnDetail.iprod,
      //     responseUpdate.rtqty,
      //   );
      // }

      const getOrderReturnDetailLastAfterUpdate = await queryRunner.manager.findOne(
        RtDetailEntity,
        {
          rtd_pid: responseUpdate.rtd_pid,
        },
      );

      await queryRunner.commitTransaction();

      return getOrderReturnDetailLastAfterUpdate;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error);

      await queryRunner.rollbackTransaction();

      if (error.code === undefined || error.code === 404) {
        throw new NotFoundException('Id wrong');
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      this.logger.log('update order return detail end process');
      await queryRunner.release();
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

  async updateOrderSaleDetailWithQueryRunner(
    queryRunner: QueryRunner,
    rth_pid: number,
    iprod: string,
    rtqty: string,
    untcode: string,
  ) {
    this.logger.log('running update rtqty to bl detail barcode : ' + iprod);
    const orderReturn = await queryRunner.manager.findOneOrFail(RtHeaderEntity, {
      where: {
        rth_pid: rth_pid,
      },
    });

    const [orderSaleDetail, currentQty] = await Promise.all([
      queryRunner.manager.findOne(BlDetailEntity, {
        where: {
          iprod: iprod,
          sono: orderReturn.rtsono,
          // solinetype: solinetype,
          untcode: untcode,
        },
      }),
      this.getCurrentRtQtyWithQueryRunner(queryRunner, orderReturn.rtsono, iprod),
    ]);

    this.logger.debug('orderSaleDetail');
    this.logger.debug({ ...orderSaleDetail });

    if (!orderSaleDetail) {
      return;
    }

    const currentRtQty = currentQty || rtqty;

    this.logger.debug('currentRtQty');
    this.logger.debug(currentRtQty);

    await queryRunner.manager.update(
      BlDetailEntity,
      { bld_pid: orderSaleDetail.bld_pid },
      {
        retqty: currentRtQty,
      },
    );
  }

  async completedOrderReturnWithTransaction(orderReturnId: number) {
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const paramsOrderReturn = { rtstatus: 'U', rth_link: 'U' };
      await queryRunner.manager.update(
        RtHeaderEntity,
        { rth_pid: orderReturnId },
        paramsOrderReturn,
      );

      const paramsOrderReturnItem = { rtlinetype: 'R', rtd_link: 'U' };
      await queryRunner.manager.update(
        RtDetailEntity,
        { rth_pid: orderReturnId },
        paramsOrderReturnItem,
      );

      const [orderReturn, orderReturnItems] = await Promise.all([
        queryRunner.manager.findOne(RtHeaderEntity, { rth_pid: orderReturnId }),
        queryRunner.manager.find(RtDetailEntity, { rth_pid: orderReturnId }),
      ]);

      const updateOrderSaleDetail = orderReturnItems.map(async (orderReturnItem) => {
        await this.updateOrderSaleDetailWithQueryRunner(
          queryRunner,
          orderReturnItem.rth_pid,
          orderReturnItem.iprod,
          orderReturnItem.rtqty,
          orderReturnItem.untcode,
        );
      });

      await Promise.all(updateOrderSaleDetail);

      // orderReturnItems.map(async (orderReturnItem) => {
      //   const [orderSaleDetail, currentQty] = await Promise.all([
      //     queryRunner.manager.findOne(BlDetailEntity, {
      //       where: {
      //         iprod: orderReturnItem.iprod,
      //         sono: orderReturn.rtsono,
      //         untcode: orderReturnItem.untcode,
      //         // solinetype: solinetype,
      //       },
      //     }),
      //     this.getCurrentRtQtyWithQueryRunner(
      //       queryRunner,
      //       orderReturn.rtsono,
      //       orderReturnItem.iprod,
      //     ),
      //   ]);

      //   this.logger.debug('orderSaleDetail');
      //   this.logger.debug({ ...orderSaleDetail });

      //   if (!orderSaleDetail) {
      //     return;
      //   }

      //   const currentRtQty = currentQty || orderReturnItem.rtqty;

      //   this.logger.debug('currentRtQty');
      //   this.logger.debug(currentRtQty);

      //   await queryRunner.manager.update(
      //     BlDetailEntity,
      //     { bld_pid: orderSaleDetail.bld_pid },
      //     {
      //       retqty: currentRtQty,
      //     },
      //   );
      // });

      const getOrderReturnLastAfterUpdate = await queryRunner.manager.findOne(
        RtHeaderEntity,
        {
          rth_pid: orderReturnId,
        },
        {
          relations: [
            'items',
            'warehouse',
            'warehouse.tambon',
            'warehouse.amphur',
            'warehouse.province',
          ],
        },
      );

      await queryRunner.commitTransaction();

      return getOrderReturnLastAfterUpdate;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error);

      await queryRunner.rollbackTransaction();

      if (error.code === undefined || error.code === 404) {
        throw new NotFoundException('Id wrong');
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      this.logger.log('update order return end process');
      await queryRunner.release();
    }
  }

  async getOrderReturnRunningNo() {
    return this.myposConnection.query('CALL usp_document_running_rt()');
    // return this.myposConnection.query('EXEC procedures.usp_document_running_rt');
  }
}
