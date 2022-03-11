import { Test, TestingModule } from '@nestjs/testing';
import { OrderSalesController } from './order-sales.controller';

describe('OrderSalesController', () => {
  let controller: OrderSalesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrderSalesController],
    }).compile();

    controller = module.get<OrderSalesController>(OrderSalesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
