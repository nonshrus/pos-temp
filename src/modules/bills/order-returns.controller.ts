import {
  Controller,
  Get,
  Body,
  Logger,
  Param,
  Post,
  Query,
  HttpCode,
  Put,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ItemsService } from '../items/items.service';
import { BillsService } from './bills.service';
import { GetAllOrderReturnQuery } from './dto/get-all-order-return-query';
import { GetOneOrderReturnParam } from './dto/get-one-order-return-param';
import { OrderReturnsService } from './order-returns.service';

@Controller('order_returns')
export class OrderReturnsController {
  private logger = new Logger(OrderReturnsController.name);

  constructor(
    private billsService: BillsService,
    private itemsService: ItemsService,
    private orderReturnsService: OrderReturnsService,
  ) {}

  @Get('/')
  async getAllOrderReturns(@Query() queryParams: GetAllOrderReturnQuery) {
    const params = { skip: queryParams.page, take: queryParams.limit || 20 };
    try {
      const orderReturns = await this.orderReturnsService.getAllOrderReturn(
        params,
      );
      return {
        order_returns: orderReturns,
      };
    } catch (error) {
      this.logger.error(error);

      if (error.code === 400) {
        throw new BadRequestException('Wrong Param');
      }

      throw new InternalServerErrorException('Something wrong');
    }
  }

  // !FIXME: test params number
  @Get('/:order_return_id')
  async getOneOrderReturn(@Param() orderReturnParam: GetOneOrderReturnParam) {
    try {
      const orderReturn = await this.orderReturnsService.getOneOrderReturn(
        orderReturnParam.order_return_id,
      );
      return orderReturn;
    } catch (error) {
      this.logger.error(error);

      if (error.code === 400) {
        throw new BadRequestException('Wrong Param');
      }

      throw new InternalServerErrorException('Something wrong');
    }
  }

  @Get('/:order_return_id/details')
  async getAllDetailOrderReturn(
    @Param('order_return_id') orderReturnId: string,
  ) {
    try {
      const orderReturnDetails =
        await this.orderReturnsService.getAllDetailOrderReturn(+orderReturnId);
      return {
        order_return_details: orderReturnDetails,
      };
    } catch (error) {
      this.logger.error(error);

      if (error.code === 400) {
        throw new BadRequestException('Wrong Param');
      }

      throw new InternalServerErrorException('Something wrong');
    }
  }

  @Put('/:order_return_header_id')
  async updateOrderReturn(
    @Param('order_return_header_id') orderReturnHeaderId: string,
  ) {
    return {
      id: 1,
      items: [],
    };
  }

  @Put('/:order_return_header_id/details/:order_return_detail_id')
  async updateOrderReturnDetail(
    @Param('order_return_header_id') orderReturnHeaderId: string,
    @Param('order_return_detail_id') orderReturnDetailId: string,
  ) {
    return {
      id: 1,
      items: [],
    };
  }
}
