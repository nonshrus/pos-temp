import { Injectable } from '@nestjs/common';
import { OrderRepository } from '../repositories/order.repository';

@Injectable()
export class OrdersService {
  constructor(private readonly orderRepository: OrderRepository) {}
}
