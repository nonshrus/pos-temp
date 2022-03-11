import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CreateSaleOrderItemDto } from './dto/create-sale-order-item.dto';
import { CreateSaleOrderDto } from './dto/create-sale-order.dto';
import { OrderSalesService } from './order-sales.service';

@Controller('sales/orders')
export class OrderSalesController {
  constructor(private readonly orderSaleService: OrderSalesService) {}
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
}
