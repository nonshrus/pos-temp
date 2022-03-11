import { Test, TestingModule } from '@nestjs/testing';
import { ItemMembersController } from './item-members.controller';

describe('ItemMembersController', () => {
  let controller: ItemMembersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ItemMembersController],
    }).compile();

    controller = module.get<ItemMembersController>(ItemMembersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
