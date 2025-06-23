import { Test, TestingModule } from '@nestjs/testing';
import { ExchangeLogController } from './exchange-log.controller';
import { ExchangeLogService } from './exchange-log.service';

describe('ExchangeLogController', () => {
  let controller: ExchangeLogController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExchangeLogController],
      providers: [ExchangeLogService],
    }).compile();

    controller = module.get<ExchangeLogController>(ExchangeLogController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
