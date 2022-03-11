import { Test, TestingModule } from '@nestjs/testing';
import { ItemMembersService } from './item-members.service';

describe('ItemMembersService', () => {
  let service: ItemMembersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ItemMembersService],
    }).compile();

    service = module.get<ItemMembersService>(ItemMembersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
