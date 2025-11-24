import { Test, TestingModule } from '@nestjs/testing';
import { ItemFreeService } from './services/item-free.service';

describe('ItemFreeService', () => {
  let service: ItemFreeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ItemFreeService],
    }).compile();

    service = module.get<ItemFreeService>(ItemFreeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
