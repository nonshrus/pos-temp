import { Test, TestingModule } from '@nestjs/testing';
import { OrderSalesService } from './order-sales.service';

describe('OrderSalesService', () => {
  let service: OrderSalesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [OrderSalesService],
    }).compile();

    service = module.get<OrderSalesService>(OrderSalesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
