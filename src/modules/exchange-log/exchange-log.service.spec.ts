import { Test, TestingModule } from '@nestjs/testing';
import { ExchangeLogService } from './exchange-log.service';

describe('ExchangeLogService', () => {
  let service: ExchangeLogService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ExchangeLogService],
    }).compile();

    service = module.get<ExchangeLogService>(ExchangeLogService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
