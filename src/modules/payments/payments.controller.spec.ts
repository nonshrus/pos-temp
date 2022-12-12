import { Test, TestingModule } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/typeorm';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { PromptpayService } from './services/promptpay.service';

describe('PaymentsController', () => {
  let paymentscontroller: PaymentsController;
  let paymentsService: PaymentsService;
  let promptpayService: PromptpayService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PaymentsController],
      providers: [
        PaymentsService,
        {
          provide: getConnectionToken(),
          useValue: {},
        },
        {
          provide: PromptpayService,
          useValue: {
            generateQrCode: jest.fn(),
          },
        },
      ],
    }).compile();

    paymentscontroller = module.get<PaymentsController>(PaymentsController);
    paymentsService = module.get<PaymentsService>(PaymentsService);
  });

  it('should be defined', () => {
    expect(paymentscontroller).toBeDefined();
  });

  describe('generatePromptpay', () => {
    it('should return qrcode string', async () => {
      const result =
        '00020101021229370016A000000677010111011300668123456785802TH530376454044.2263045D49';

      jest.spyOn(paymentsService, 'generatePromptpay').mockImplementation(() => result);
      // jest.spyOn(promptpayService, 'generateQrCode').mockImplementation(() => result);
      const generatePromptpayDto = {
        amount: '98.23',
      };

      const mockResponse = { success: true, data: { qrcode_string: result } };
      const qrcode = paymentscontroller.generatePromptpay(generatePromptpayDto);
      console.log(qrcode);
      expect(qrcode).toMatchObject(mockResponse);
    });
  });
});
