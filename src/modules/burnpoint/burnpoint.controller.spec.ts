import { Test, TestingModule } from '@nestjs/testing';
import { BurnpointController } from './burnpoint.controller';
import { BurnpointService } from './burnpoint.service';

describe('BurnpointController', () => {
  let controller: BurnpointController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BurnpointController],
      providers: [BurnpointService],
    }).compile();

    controller = module.get<BurnpointController>(BurnpointController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
