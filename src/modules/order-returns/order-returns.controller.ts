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
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CommonHttpException } from 'src/common/common-http.exception';
import { CompletedOrderReturnDto } from '../bills/dto/completed-order-return.dto';
import { UpdateReturnDto } from './dto';
import { GetAllOrderReturnQuery } from './dto/get-all-order-return-query';
import { GetOneOrderReturnParam } from './dto/get-one-order-return-param';
import { UpdateReturnItemDto } from './dto/update-return-item.dto';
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

    try {
      const orderReturns = await this.orderReturnsService.getAllOrderReturn(queryString);
      this.logger.log(' get all order return completed');
      return {
        order_returns: orderReturns,
      };
    } catch (error) {
      throw new CommonHttpException(error);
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
      throw new CommonHttpException(error);
    }
  }

  @Get('/:return_no')
  async getReturn(@Param('return_no') returnNo: string) {
    this.logger.log('get one order return by returnNo ' + returnNo);
    try {
      const orderReturn = await this.orderReturnsService.getReturnWithItems(returnNo);

      if (!orderReturn) {
        throw new NotFoundException('not found order return by return no ' + returnNo);
      }

      return { data: orderReturn };
    } catch (error) {
      throw new CommonHttpException(error);
    }
  }

  @Get('/:return_no/items')
  async getAllDetailOrderReturn(@Param('return_no') returnNo: string) {
    this.logger.log('get all detail of order return by returnNo ' + returnNo);
    const returnItems = await this.orderReturnsService.getReturnItems(returnNo);
    this.logger.log('get all detail of order return completed');

    return {
      data: returnItems,
    };
  }
  // !remove: 20220401
  // @Get('/:order_return_id/details')
  // async getAllDetailOrderReturn(@Param('order_return_id') orderReturnId: string) {
  //   this.logger.log('get all detail of order return by order_return_id ' + orderReturnId);
  //   try {
  //     const orderReturnDetails = await this.orderReturnsService.getAllDetailOrderReturn(
  //       +orderReturnId,
  //     );
  //     this.logger.log('get all detail of order return completed');
  //     return {
  //       order_return_details: orderReturnDetails,
  //     };
  //   } catch (error) {
  //     throw new CommonHttpException(error);
  //   }
  // }

  @Post('/:return_no/cancel')
  async cancelReturn(@Param('return_no') returnNo: string) {
    const returnOrder = await this.orderReturnsService.cancelReturn(returnNo);
    return { message: 'Cancel Return Completed', data: returnOrder };
  }

  @Post('/:return_no/completed')
  async completedOrderReturn(@Param('return_no') returnNo: string) {
    const completedOrderReturn = await this.orderReturnsService.completedReturn(returnNo);
    return {
      message: 'completed order return success',
      data: completedOrderReturn,
    };
  }

  // !remove: 20220401
  // @Put('/details/:order_return_detail_id')
  // async updateOrderReturnDetail(
  //   @Param('order_return_detail_id') orderReturnDetailId: string,
  //   @Body() updateRtDetailDto: UpdateRtDetailDto,
  // ) {
  //   const detailId: number = +orderReturnDetailId;

  //   this.logger.log('update rt detail dto');
  //   this.logger.log({ ...updateRtDetailDto });

  //   try {
  //     const update = await this.orderReturnsService.updateOrderReturnDetail(
  //       detailId,
  //       updateRtDetailDto,
  //     );

  //     return update;
  //   } catch (error) {
  //     throw new CommonHttpException(error);
  //   }
  // }

  @Put('/:return_no/items/:barcode')
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateReturnItem(
    @Param('return_no') returnNo: string,
    @Param('barcode') barcode: string,
    @Body() update: UpdateReturnItemDto,
  ) {
    const returnItem = await this.orderReturnsService.updateReturnItem(returnNo, barcode, update);

    return {
      data: returnItem,
    };
  }

  @Put('/:return_no')
  async updateReturn(@Param('return_no') returnNo: string, @Body() updateReturn: UpdateReturnDto) {
    const returnOrder = await this.orderReturnsService.updateReturn(returnNo, updateReturn);
    return { message: 'Update Return Completed', data: returnOrder };
  }

  // !remove: 20220401
  // @Put('/:order_return_header_id')
  // async updateOrderReturn(
  //   @Param('order_return_header_id') orderReturnHeaderId: string,
  //   @Body() updateRtHeaderItemsDto: UpdateRtHeaderItemsDto,
  // ) {
  //   const headerId = +orderReturnHeaderId;

  //   this.logger.log('update order return by ' + orderReturnHeaderId);
  //   this.logger.log({ ...updateRtHeaderItemsDto });

  //   try {
  //     const update = await this.orderReturnsService.updateOrderReturnWithTransaction(
  //       headerId,
  //       updateRtHeaderItemsDto,
  //     );

  //     return update;
  //   } catch (error) {
  //     throw new CommonHttpException(error);
  //   }
  // }
}
