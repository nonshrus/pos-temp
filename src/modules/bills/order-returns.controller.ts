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
  NotFoundException,
} from '@nestjs/common';
import { ItemsService } from '../items/items.service';
import { BillsService } from './bills.service';
import { CompletedOrderReturnDto } from './dto/completed-order-return.dto';
import { GetAllOrderReturnQuery } from './dto/get-all-order-return-query';
import { GetOneOrderReturnParam } from './dto/get-one-order-return-param';
import { UpdateRtDetailDto } from './dto/update-rt-detail.dto';
import { UpdateRtHeaderItemsDto } from './dto/update-rt-header-items.dto';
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
    const params = { skip: queryParams.offset, take: queryParams.limit || 20 };
    try {
      const orderReturns = await this.orderReturnsService.getAllOrderReturn(params);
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

  @Get('/reasons')
  async getAllReasons() {
    try {
      const reasons = await this.orderReturnsService.getAllReasons();
      return {
        reasons: reasons,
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
  async getAllDetailOrderReturn(@Param('order_return_id') orderReturnId: string) {
    try {
      const orderReturnDetails = await this.orderReturnsService.getAllDetailOrderReturn(
        +orderReturnId,
      );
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

  @Post('/completed')
  async completedOrderReturn(@Body() completedOrderReturnDto: CompletedOrderReturnDto) {
    const orderReturnId = parseInt(completedOrderReturnDto.order_return_id);
    try {
      this.logger.log('completed order return ' + orderReturnId);
      const completedOrderReturn =
        await this.orderReturnsService.completedOrderReturnWithTransaction(orderReturnId);
      return {
        message: 'completed order return success',
        order_return: completedOrderReturn,
      };
    } catch (error) {
      this.logger.error(error);

      if (error.code === 400) {
        throw new BadRequestException('Wrong Param');
      }

      throw new InternalServerErrorException('Something wrong');
    }
  }

  @Put('/details/:order_return_detail_id')
  async updateOrderReturnDetail(
    @Param('order_return_detail_id') orderReturnDetailId: string,
    @Body() updateRtDetailDto: UpdateRtDetailDto,
  ) {
    const detailId: number = +orderReturnDetailId;

    this.logger.debug('update rt detail dto');
    this.logger.debug({ ...updateRtDetailDto });

    try {
      const update = await this.orderReturnsService.updateOrderReturnDetail(
        detailId,
        updateRtDetailDto,
      );

      return update;
    } catch (error) {
      this.logger.error(error);

      if (error.code === 400) {
        throw new BadRequestException('Wrong Param');
      }

      if (error.code === 404 || error.code === undefined) {
        throw new NotFoundException('Not Found');
      }

      throw new InternalServerErrorException('Something wrong');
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
      this.logger.error(error);

      if (error.code === 400) {
        throw new BadRequestException('Wrong Param');
      }

      if (error.code === 404 || error.code === undefined) {
        throw new NotFoundException('Not Found');
      }

      throw new InternalServerErrorException('Something wrong');
    }
  }
}
