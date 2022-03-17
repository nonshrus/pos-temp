import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CreateSaleOrderItemDto } from './dto/create-sale-order-item.dto';
import { CreateSaleOrderDto } from './dto/create-sale-order.dto';
import { UpdateSaleOrderDto } from './dto/update-sale-order.dto';
import { OrderSalesService } from './order-sales.service';

@Controller('sales/orders')
export class OrderSalesController {
  constructor(private readonly orderSaleService: OrderSalesService) {}

  @Get('/:order_id')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getOrder(@Param('order_id') orderId: number) {
    const foundOrder = await this.orderSaleService.getOrder(orderId);
    if (!foundOrder) {
      throw new HttpException(`Not found order ${orderId}`, HttpStatus.NOT_FOUND);
    }
    const order = await this.orderSaleService.getOrderAndItems(orderId);
    return order;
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
    return { message: 'Create item of sale order successfully', data: item };
  }

  @Patch('/:order_id')
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateOrderSomeField(
    @Param('order_id') orderId: number,
    @Body() updateBody: UpdateSaleOrderDto,
  ) {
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
  async updateOrderItemSomeField(
    @Param('order_id') orderId: number,
    @Param('item_id') itemId: number,
    @Body() updateBody: UpdateSaleOrderDto,
  ) {
    if (!Object.keys(updateBody).length) {
      throw new HttpException(
        'Not found field To update ' + orderId + ' item ' + itemId,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Update item
  }
}
