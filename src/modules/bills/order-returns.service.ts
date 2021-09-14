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
      relations: ['items'],
      where: { rth_pid: orderReturnHeaderId },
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

      let prepareOrderReturnDetailsFromDB = [...orderReturnDetails];

      // ยกเลิกรายการ หรือ อัพเดต  ปรับปรุงสถานะตัวลูก
      if (
        orderReturnHeader.rtstatus === 'C' ||
        orderReturnHeader.rtstatus === 'U'
      ) {
        prepareOrderReturnDetailsFromDB = prepareOrderReturnDetailsFromDB.map(
          (itemFormDb) => {
            return { ...itemFormDb, rtdstatus: orderReturnHeader.rtstatus };
          },
        );
      }

      // จบกระบวนการอัพเข้า odoo
      if (orderReturnHeader.rth_link === 'U') {
        prepareOrderReturnDetailsFromDB = prepareOrderReturnDetailsFromDB.map(
          (itemFormDb) => {
            return { ...itemFormDb, rtd_link: 'U' };
          },
        );
      }

      const updateReturnDetail = prepareOrderReturnDetailsFromDB.map(
        async (itemFormDb) => {
          // อัพเดตของใหม่ ถ้ามี
          if (items && items.length > 0) {
            this.logger.log('have new items');
            const getItemForUpdate = items.find((i) => {
              return i.rtd_pid == itemFormDb.rtd_pid;
            });

            const { rtd_pid, rtd_link } = getItemForUpdate;

            const prepareParams = this.calculateQtyAndAmount(
              itemFormDb,
              getItemForUpdate,
            );

            await queryRunner.manager.update(
              RtDetailEntity,
              { rtd_pid: rtd_pid },
              prepareParams,
            );

            const rtqtyAfterUpdate = getItemForUpdate.rtqty || itemFormDb.rtqty;

            // ? อัพเดตเข้า bl_detail เฉพาะปิดกระบวนการเท่านั้น
            if (rtd_link === 'U' || itemFormDb.rtd_link === 'U') {
              await this.updateOrderSaleDetailWithQueryRunner(
                queryRunner,
                itemFormDb.rth_pid,
                itemFormDb.iprod,
                rtqtyAfterUpdate,
              );
            }
          } else {
            this.logger.log('not have new items');
            const rtqtyAfterUpdate = itemFormDb.rtqty;
            // ? อัพเดตเข้า bl_detail เฉพาะปิดกระบวนการเท่านั้น
            if (itemFormDb.rtd_link === 'U') {
              await this.updateOrderSaleDetailWithQueryRunner(
                queryRunner,
                itemFormDb.rth_pid,
                itemFormDb.iprod,
                rtqtyAfterUpdate,
              );
            }
          }
        },
      );

      await Promise.all(updateReturnDetail);

      const updateOrderReturn = { ...orderReturn, ...orderReturnHeader };

      const responseUpdate = await queryRunner.manager.save(
        RtHeaderEntity,
        updateOrderReturn,
      );

      const getOrderReturnLastAfterUpdate = await queryRunner.manager.findOne(
        RtHeaderEntity,
        {
          rth_pid: responseUpdate.rth_pid,
        },
        { relations: ['items'] },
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

  async updateOrderReturnDetail(
    orderReturnDetailId: number,
    updateRtDetailDto: UpdateRtDetailDto,
  ) {
    this.logger.log(`Update ${orderReturnDetailId}`);
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const orderReturnDetail = await queryRunner.manager.findOneOrFail(
        RtDetailEntity,
        {
          where: { rtd_pid: orderReturnDetailId },
        },
      );

      if (!orderReturnDetail) {
        throw new NotFoundException('Id wrong');
      }

      let prepareParams = { ...orderReturnDetail, ...updateRtDetailDto };

      if (updateRtDetailDto.rtqty) {
        prepareParams = this.calculateQtyAndAmount(
          orderReturnDetail,
          updateRtDetailDto,
        );
      }

      const responseUpdate = await queryRunner.manager.save(
        RtDetailEntity,
        prepareParams,
      );

      // ! ยกเลิก 20210914 อัพเดตขึ้น bl_detail ได้จาก ปิด order เท่านั้น
      // if (updateRtDetailDto.rtd_link === 'U') {
      //   await this.updateOrderSaleDetailWithQueryRunner(
      //     queryRunner,
      //     responseUpdate.rth_pid,
      //     orderReturnDetail.iprod,
      //     responseUpdate.rtqty,
      //   );
      // }

      const getOrderReturnDetailLastAfterUpdate =
        await queryRunner.manager.findOne(RtDetailEntity, {
          rtd_pid: responseUpdate.rtd_pid,
        });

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
  ) {
    const orderReturn = await queryRunner.manager.findOneOrFail(
      RtHeaderEntity,
      {
        where: {
          rth_pid: rth_pid,
        },
      },
    );

    const orderSaleDetail = await queryRunner.manager.findOneOrFail(
      BlDetailEntity,
      {
        where: {
          iprod: iprod,
          sono: orderReturn.rtsono,
        },
      },
    );

    await queryRunner.manager.update(
      BlDetailEntity,
      { bld_pid: orderSaleDetail.bld_pid },
      {
        retqty: rtqty,
      },
    );
  }
}
