import { Test, TestingModule } from '@nestjs/testing';
import { CustomerBranchesService } from './customer-branches.service';

describe('CustomerBranchesService', () => {
  let service: CustomerBranchesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CustomerBranchesService],
    }).compile();

    service = module.get<CustomerBranchesService>(CustomerBranchesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
