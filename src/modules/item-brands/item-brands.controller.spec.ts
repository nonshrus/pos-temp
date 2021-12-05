import { Test, TestingModule } from '@nestjs/testing';
import { ItemBrandsController } from './item-brands.controller';

describe('ItemBrandsController', () => {
  let controller: ItemBrandsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ItemBrandsController],
    }).compile();

    controller = module.get<ItemBrandsController>(ItemBrandsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
