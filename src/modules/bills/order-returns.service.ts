import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { Connection, Like } from 'typeorm';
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

@Injectable()
export class OrderReturnsService {
  private logger = new Logger(OrderReturnsService.name);

  constructor(
    private myposConnection: Connection,
    private rtHeaderRepository: RtHeaderRepository,
    private rtDetailRepository: RtDetailRepository,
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

  async updateOneDetailOrderReturn() {}

  async updateOrderReturn() {}

  async updateOrderReturnWithTransaction(
    orderReturnId: number,
    updateRtHeaderItemsDto: UpdateRtHeaderItemsDto,
  ) {
    const { items, childs, ...orderReturnHeader } = updateRtHeaderItemsDto;
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [orderReturn, orderReturnDetail] = await Promise.all([
        this.getOneOrderReturn(orderReturnId),
        this.getAllDetailOrderReturn(orderReturnId),
      ]);

      // let updateReturnDetail = [];
      // orderReturnDetail.map((item) => {
      //   const orderReturnDetailInstance = queryRunner.manager.create(
      //     RtDetailEntity,
      //     item,
      //   );
      //   return orderReturnDetailInstance;
      // });

      if (items && items.length > 0) {
        const updateReturnDetail = orderReturnDetail.map(async (itemFormDb) => {
          const getItemForUpdate = items.find((i) => {
            return i.rtd_pid == itemFormDb.rtd_pid;
          });

          const { rtd_pid, ...itemUpdate } = getItemForUpdate;

          await queryRunner.manager.update(
            RtDetailEntity,
            { rtd_pid: rtd_pid },
            itemUpdate,
          );
        });

        await Promise.all(updateReturnDetail);
      }

      // await queryRunner.manager.save(RtDetailEntity, updateReturnDetail);

      const updateOrderReturn = { ...orderReturn, ...orderReturnHeader };

      await queryRunner.manager.save(RtHeaderEntity, updateOrderReturn);

      const getOrderReturnLastAfterUpdate = await queryRunner.manager.findOne(
        RtHeaderEntity,
        {
          rth_pid: orderReturnId,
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
    try {
      const orderReturnDetail = await this.rtDetailRepository.findOneOrFail({
        where: { rtd_pid: orderReturnDetailId },
      });

      if (!orderReturnDetail) {
        throw new NotFoundException('Id wrong');
      }

      this.logger.debug(`OrderDetail: ${orderReturnDetail} `);
      this.logger.debug({ ...orderReturnDetail });
      this.logger.debug('Update Rt Detail Dto');
      this.logger.debug({ ...updateRtDetailDto });

      const prepareParams = { ...orderReturnDetail, ...updateRtDetailDto };

      this.logger.debug(prepareParams);

      const responseUpdate = await this.rtDetailRepository.save(prepareParams);

      return responseUpdate;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error);

      if (error.code === undefined || error.code === 404) {
        throw new NotFoundException('Id wrong');
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      this.logger.log('update order return detail end process');
    }
  }
}
