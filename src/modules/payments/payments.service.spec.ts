import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/typeorm';
import { PaymentsService } from './payments.service';
import { PromptpayService } from './services/promptpay.service';

describe('PaymentsService', () => {
  let promptpayService: PromptpayService;
  let paymentsService: PaymentsService;

  let mockMyposConnection = {
    manager: {
      findOne: jest.fn(),
    },
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: getConnectionToken(),
          useValue: mockMyposConnection,
        },
        {
          provide: PromptpayService,
          useValue: {
            generateQrCode: jest.fn(),
          },
        },
      ],
    }).compile();

    paymentsService = moduleRef.get<PaymentsService>(PaymentsService);
    promptpayService = moduleRef.get<PromptpayService>(PromptpayService);
  });

  describe('generatePromptpay', () => {
    it('should return qrcode string', async () => {
      const result =
        '00020101021229370016A000000677010111011300668123456785802TH530376454044.2263045D49';

      jest.spyOn(promptpayService, 'generateQrCode').mockImplementation(() => result);
      const generatePromptpayDto = {
        amount: '98.23',
      };
      const qrcode = paymentsService.generatePromptpay(generatePromptpayDto);
      console.log(qrcode);
      expect(qrcode).toBe(result);
    });
  });
});
