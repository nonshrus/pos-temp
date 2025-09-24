import { Test, TestingModule } from '@nestjs/testing';
import { LoginMobileController } from './login-mobile.controller';
import { LoginMobileService } from './login-mobile.service';

describe('LoginMobileController', () => {
  let controller: LoginMobileController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LoginMobileController],
      providers: [LoginMobileService],
    }).compile();

    controller = module.get<LoginMobileController>(LoginMobileController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
