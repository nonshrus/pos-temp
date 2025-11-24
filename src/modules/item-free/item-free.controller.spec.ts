import { Test, TestingModule } from '@nestjs/testing';
import { ItemFreeController } from './controllers/item-free.controller';
import { ItemFreeService } from './services/item-free.service';

describe('ItemFreeController', () => {
  let controller: ItemFreeController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ItemFreeController],
      providers: [ItemFreeService],
    }).compile();

    controller = module.get<ItemFreeController>(ItemFreeController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
