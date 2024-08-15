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
import { UpdateReturnDto } from './dto';
import { GetAllOrderReturnQuery } from './dto/get-all-order-return-query';
import { UpdateReturnItemDto } from './dto/update-return-item.dto';
import { OrderReturnsService } from './order-returns.service';
import {
  CreateReturnVerifyOtpDto,
  GetReturnVerifyOtpDto,
} from './dto/create-return-verify-otp.dto';

@Controller('order_returns')
export class OrderReturnsController {
  private logger = new Logger(OrderReturnsController.name);

  constructor(private orderReturnsService: OrderReturnsService) {}

  @Get('/')
  async getAllOrderReturns(@Query() queryString: GetAllOrderReturnQuery) {
    this.logger.log(
      `get all order return offset ${queryString.offset} and limit ${queryString.limit}`
    );

    try {
      const orderReturns = await this.orderReturnsService.getAllOrderReturn(queryString);
      this.logger.log(' get all order return completed');
      return {
        data: orderReturns,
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
        data: reasons,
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

  @Put('/:return_no/items/:seq_no')
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateReturnItem(
    @Param('return_no') returnNo: string,
    @Param('seq_no') seqNo: string,
    @Body() update: UpdateReturnItemDto
  ) {
    const returnItem = await this.orderReturnsService.updateReturnItem(returnNo, seqNo, update);

    return {
      data: returnItem,
    };
  }

  @Put('/:return_no')
  async updateReturn(@Param('return_no') returnNo: string, @Body() updateReturn: UpdateReturnDto) {
    const returnOrder = await this.orderReturnsService.updateReturn(returnNo, updateReturn);
    return { message: 'Update Return Completed', data: returnOrder };
  }

  @Post('/otp/create')
  async createReturnVerifyOtp(@Body() updateReturn: CreateReturnVerifyOtpDto) {
    await this.orderReturnsService.createReturnVerifyOtp(updateReturn);
    return { message: 'Create OTP Completed', data: true };
  }

  @Post('/otp/verify')
  async getReturnVerifyOtpBySubmit(@Body() getReturnVerifyOtpDto: GetReturnVerifyOtpDto) {
    const verifyOtp = await this.orderReturnsService.findReturnVerifyOtpBySubmit(
      getReturnVerifyOtpDto
    );
    if (!verifyOtp) {
      throw new NotFoundException(`OTP incorrect`);
    }
    return {
      status: 200,
    };
  }
}
