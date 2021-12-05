import { Test, TestingModule } from '@nestjs/testing';
import { ItemBrandsService } from './item-brands.service';

describe('ItemBrandsService', () => {
  let service: ItemBrandsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ItemBrandsService],
    }).compile();

    service = module.get<ItemBrandsService>(ItemBrandsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
