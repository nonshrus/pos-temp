import { Test, TestingModule } from '@nestjs/testing';
import { RunningController } from './running.controller';

describe('RunningController', () => {
  let controller: RunningController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RunningController],
    }).compile();

    controller = module.get<RunningController>(RunningController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
