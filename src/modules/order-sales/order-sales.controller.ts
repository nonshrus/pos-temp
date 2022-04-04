import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Logger,
  Param,
  Patch,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  UpdateSaleOrderDto,
  CreateSaleOrderDto,
  CreateSaleOrderItemDto,
  UpdateOrderItemDto,
  CreateReturnDto,
  DiscountOrderDto,
  PaymentOrderDto,
} from './dto';

import { OrderSalesService } from './order-sales.service';

@Controller('sales/orders')
export class OrderSalesController {
  private readonly logger = new Logger(OrderSalesController.name);
  constructor(private readonly orderSaleService: OrderSalesService) {}

  @Get('/:order_no')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getOrder(@Param('order_no') orderNo: string) {
    const foundOrder = await this.orderSaleService.getOrder(orderNo);
    if (!foundOrder) {
      throw new HttpException(`Not found order ${orderNo}`, HttpStatus.NOT_FOUND);
    }
    const order = await this.orderSaleService.getOrderAndItems(orderNo);
    return {
      data: order,
    };
  }

  @Get('/:order_no/items')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getOrderItems(@Param('order_no') orderNo: string) {
    const foundOrder = await this.orderSaleService.getOrder(orderNo);
    if (!foundOrder) {
      throw new HttpException(`Not found order ${orderNo}`, HttpStatus.NOT_FOUND);
    }
    const items = await this.orderSaleService.getOrderItems(orderNo);
    return {
      data: items,
    };
  }

  @Post('/')
  @UsePipes(new ValidationPipe({ transform: true }))
  async createOrder(@Body() createSaleOrderDto: CreateSaleOrderDto) {
    const item = await this.orderSaleService.createOrder(createSaleOrderDto);
    return {
      message: 'Create order successfully',
      data: item,
    };
  }

  @Post('/:order_no/items')
  @UsePipes(new ValidationPipe({ transform: true }))
  async createOrderItem(
    @Body() createSaleOrderItemDto: CreateSaleOrderItemDto,
    @Param('order_no') orderNo: string,
  ) {
    const item = await this.orderSaleService.createOrderItem(orderNo, createSaleOrderItemDto);
    return {
      message: 'Create item of sale order successfully',
      data: item,
    };
  }

  @Post('/:order_no/summary')
  @UsePipes(new ValidationPipe({ transform: true }))
  async summaryOrder(@Param('order_no') orderNo: string) {
    const order = await this.orderSaleService.summaryOrder(orderNo);

    return {
      message: 'Summary order completed',
      data: order,
    };
  }

  @Post('/:order_no/pre_payments')
  @UsePipes(new ValidationPipe({ transform: true }))
  async prePaymentOrder(
    @Param('order_no') orderNo: string,
    @Body() paymentOrderDto: PaymentOrderDto,
  ) {
    const order = await this.orderSaleService.prePaymentOrder(orderNo, paymentOrderDto);

    return {
      message: 'Pre payment order completed',
      data: order,
    };
  }

  @Post('/:order_id/payments')
  @UsePipes(new ValidationPipe({ transform: true }))
  async paymentOrder(@Param('order_no') orderNo: string) {
    const order = await this.orderSaleService.paymentOrder(orderNo);

    return {
      message: 'Payment order completed',
      data: order,
    };
  }

  @Post('/:order_id/returns')
  @UsePipes(new ValidationPipe({ transform: true }))
  async returnOrder(@Param('order_id') orderId: number, @Body() createReturnDto: CreateReturnDto) {
    this.logger.log(`--> Start Process return on ${orderId}`);
    const order = await this.orderSaleService.returnOrder(orderId, createReturnDto);

    return {
      message: 'Return order completed',
      data: order,
    };
  }

  /**
   *
   * @param orderId
   * @param discountOrderDto
   */
  @Post('/:order_no/discount')
  @UsePipes(new ValidationPipe({ transform: true }))
  async discountOrder(
    @Param('order_no') orderNo: string,
    @Body() discountOrderDto: DiscountOrderDto,
  ) {
    const order = await this.orderSaleService.discountOrder(orderNo, discountOrderDto);

    return {
      message: 'Discount order completed',
      data: order,
    };
  }

  @Patch('/:order_no')
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateOrder(@Param('order_no') orderNo: string, @Body() updateBody: UpdateSaleOrderDto) {
    if (!Object.keys(updateBody).length) {
      throw new HttpException('Not found field To update ' + orderNo, HttpStatus.BAD_REQUEST);
    }

    await this.orderSaleService.updateOrder(orderNo, updateBody);

    const order = await this.orderSaleService.getOrderAndItems(orderNo);

    return {
      message: 'Update successfully',
      data: order,
    };
  }

  @Patch('/:order_no/items/:item_id')
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateOrderItem(
    @Param('order_no') orderNo: string,
    @Param('item_id') itemId: number,
    @Body() updateBody: UpdateOrderItemDto,
  ) {
    if (!Object.keys(updateBody).length) {
      throw new HttpException(
        'Not found field To update ' + orderNo + ' item ' + itemId,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Update item
    const item = await this.orderSaleService.updateOrderItem(orderNo, itemId, updateBody);

    return {
      message: 'Update successfully',
      data: item,
    };
  }
}
