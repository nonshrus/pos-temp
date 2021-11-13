import {
  Controller,
  Get,
  Body,
  Logger,
  Param,
  Post,
  Query,
  Put,
  NotFoundException,
  HttpException,
} from '@nestjs/common';
import { CompletedOrderReturnDto } from '../bills/dto/completed-order-return.dto';
import { GetAllOrderReturnQuery } from './dto/get-all-order-return-query';
import { GetOneOrderReturnParam } from './dto/get-one-order-return-param';
import { UpdateRtDetailDto } from './dto/update-rt-detail.dto';
import { UpdateRtHeaderItemsDto } from './dto/update-rt-header-items.dto';
import { OrderReturnsService } from './order-returns.service';

@Controller('order_returns')
export class OrderReturnsController {
  private logger = new Logger(OrderReturnsController.name);

  constructor(private orderReturnsService: OrderReturnsService) {}

  @Get('/')
  async getAllOrderReturns(@Query() queryString: GetAllOrderReturnQuery) {
    this.logger.log(
      `get all order return offset ${queryString.offset} and limit ${queryString.limit}`,
    );
    const params = { skip: queryString.offset, take: queryString.limit || 20 };
    try {
      const orderReturns = await this.orderReturnsService.getAllOrderReturn(params);
      this.logger.log(' get all order return completed');
      return {
        order_returns: orderReturns,
      };
    } catch (error) {
      this.logger.error({ ...error });
      throw new HttpException(
        {
          status: error.status,
          message: error.message,
        },
        error.status,
      );
    }
  }

  @Get('/reasons')
  async getAllReasons() {
    this.logger.log('get all reasons');
    try {
      const reasons = await this.orderReturnsService.getAllReasons();
      this.logger.log('get all reasons completed');
      return {
        reasons: reasons,
      };
    } catch (error) {
      this.logger.error({ ...error });
      throw new HttpException(
        {
          status: error.status,
          message: error.message,
        },
        error.status,
      );
    }
  }

  // !FIXME: test params number
  @Get('/:order_return_id')
  async getOneOrderReturn(@Param() orderReturnParam: GetOneOrderReturnParam) {
    this.logger.log('get one order return by id ' + orderReturnParam.order_return_id);
    try {
      const orderReturn = await this.orderReturnsService.getOneOrderReturn(
        orderReturnParam.order_return_id,
      );

      if (!orderReturn) {
        throw new NotFoundException(
          'not found order return by id ' + orderReturnParam.order_return_id,
        );
      }
      this.logger.debug(orderReturn);
      this.logger.log('get one order return completed');
      return orderReturn || null;
    } catch (error) {
      this.logger.error({ ...error });
      throw new HttpException(
        {
          status: error.status,
          message: error.message,
        },
        error.status,
      );
    }
  }

  @Get('/:order_return_id/details')
  async getAllDetailOrderReturn(@Param('order_return_id') orderReturnId: string) {
    this.logger.log('get all detail of order return by order_return_id ' + orderReturnId);
    try {
      const orderReturnDetails = await this.orderReturnsService.getAllDetailOrderReturn(
        +orderReturnId,
      );
      this.logger.log('get all detail of order return completed');
      return {
        order_return_details: orderReturnDetails,
      };
    } catch (error) {
      this.logger.error({ ...error });
      throw new HttpException(
        {
          status: error.status,
          message: error.message,
        },
        error.status,
      );
    }
  }

  @Post('/completed')
  async completedOrderReturn(@Body() completedOrderReturnDto: CompletedOrderReturnDto) {
    const orderReturnId = parseInt(completedOrderReturnDto.order_return_id);
    this.logger.log('completed order return ' + orderReturnId);
    try {
      const completedOrderReturn =
        await this.orderReturnsService.completedOrderReturnWithTransaction(orderReturnId);
      return {
        message: 'completed order return success',
        order_return: completedOrderReturn,
      };
    } catch (error) {
      this.logger.error({ ...error });
      throw new HttpException(
        {
          status: error.status,
          message: error.message,
        },
        error.status,
      );
    }
  }

  @Put('/details/:order_return_detail_id')
  async updateOrderReturnDetail(
    @Param('order_return_detail_id') orderReturnDetailId: string,
    @Body() updateRtDetailDto: UpdateRtDetailDto,
  ) {
    const detailId: number = +orderReturnDetailId;

    this.logger.log('update rt detail dto');
    this.logger.log({ ...updateRtDetailDto });

    try {
      const update = await this.orderReturnsService.updateOrderReturnDetail(
        detailId,
        updateRtDetailDto,
      );

      return update;
    } catch (error) {
      this.logger.error({ ...error });
      throw new HttpException(
        {
          status: error.status,
          message: error.message,
        },
        error.status,
      );
    }
  }

  @Put('/:order_return_header_id')
  async updateOrderReturn(
    @Param('order_return_header_id') orderReturnHeaderId: string,
    @Body() updateRtHeaderItemsDto: UpdateRtHeaderItemsDto,
  ) {
    const headerId = +orderReturnHeaderId;

    this.logger.log('update order return');
    this.logger.debug({ ...updateRtHeaderItemsDto });

    try {
      const update = await this.orderReturnsService.updateOrderReturnWithTransaction(
        headerId,
        updateRtHeaderItemsDto,
      );

      return update;
    } catch (error) {
      this.logger.error({ ...error });
      throw new HttpException(
        {
          status: error.status,
          message: error.message,
        },
        error.status,
      );
    }
  }
}
