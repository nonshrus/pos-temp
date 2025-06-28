import { Test, TestingModule } from '@nestjs/testing';
import { BurnpointService } from './burnpoint.service';

describe('BurnpointService', () => {
  let service: BurnpointService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BurnpointService],
    }).compile();

    service = module.get<BurnpointService>(BurnpointService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
