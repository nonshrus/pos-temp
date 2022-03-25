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

  @Get('/:order_id')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getOrder(@Param('order_id') orderId: number) {
    const foundOrder = await this.orderSaleService.getOrder(orderId);
    if (!foundOrder) {
      throw new HttpException(`Not found order ${orderId}`, HttpStatus.NOT_FOUND);
    }
    const order = await this.orderSaleService.getOrderAndItems(orderId);
    return {
      data: order,
    };
  }

  @Get('/:order_id/items')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getOrderItems(@Param('order_id') orderId: number) {
    const foundOrder = await this.orderSaleService.getOrder(orderId);
    if (!foundOrder) {
      throw new HttpException(`Not found order ${orderId}`, HttpStatus.NOT_FOUND);
    }
    const items = await this.orderSaleService.getOrderItems(orderId);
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

  @Post('/:order_id/items')
  @UsePipes(new ValidationPipe({ transform: true }))
  async createOrderItem(
    @Body() createSaleOrderItemDto: CreateSaleOrderItemDto,
    @Param('order_id') orderId: number,
  ) {
    const item = await this.orderSaleService.createOrderItem(orderId, createSaleOrderItemDto);
    return {
      message: 'Create item of sale order successfully',
      data: item,
    };
  }

  @Post('/:order_id/summary')
  @UsePipes(new ValidationPipe({ transform: true }))
  async summaryOrder(@Param('order_id') orderId: number) {
    const order = await this.orderSaleService.summaryOrder(orderId);

    return {
      message: 'Summary order completed',
      data: order,
    };
  }

  @Patch('/:order_id/pre_payments')
  @UsePipes(new ValidationPipe({ transform: true }))
  async prePaymentOrder(
    @Param('order_id') orderId: number,
    @Body() paymentOrderDto: PaymentOrderDto,
  ) {
    const order = await this.orderSaleService.paymentOrder(orderId);

    return {
      message: 'Summary order completed',
      data: order,
    };
  }

  @Post('/:order_id/payments')
  @UsePipes(new ValidationPipe({ transform: true }))
  async paymentOrder(@Param('order_id') orderId: number, @Body() paymentOrderDto: PaymentOrderDto) {
    const order = await this.orderSaleService.paymentOrder(orderId);

    return {
      message: 'Summary order completed',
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
  @Post('/:order_id/discount')
  @UsePipes(new ValidationPipe({ transform: true }))
  async discountOrder(
    @Param('order_id') orderId: number,
    @Body() discountOrderDto: DiscountOrderDto,
  ) {
    const order = await this.orderSaleService.discountOrder(orderId, discountOrderDto);

    return {
      message: 'Discount order completed',
      data: order,
    };
  }

  @Patch('/:order_id')
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateOrder(@Param('order_id') orderId: number, @Body() updateBody: UpdateSaleOrderDto) {
    if (!Object.keys(updateBody).length) {
      throw new HttpException('Not found field To update ' + orderId, HttpStatus.BAD_REQUEST);
    }

    await this.orderSaleService.updateOrder(orderId, updateBody);

    const order = await this.orderSaleService.getOrderAndItems(orderId);

    return {
      message: 'Update successfully',
      data: order,
    };
  }

  @Patch('/:order_id/items/:item_id')
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateOrderItem(
    @Param('order_id') orderId: number,
    @Param('item_id') itemId: number,
    @Body() updateBody: UpdateOrderItemDto,
  ) {
    if (!Object.keys(updateBody).length) {
      throw new HttpException(
        'Not found field To update ' + orderId + ' item ' + itemId,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Update item
    const item = await this.orderSaleService.updateOrderItem(orderId, itemId, updateBody);

    return {
      message: 'Update successfully',
      data: item,
    };
  }
}
