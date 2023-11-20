import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/typeorm';
import { PaymentsService } from './payments.service';
import { PromptpayService } from './services/promptpay.service';

describe('PaymentsService', () => {
  let promptpayService: PromptpayService;
  let paymentsService: PaymentsService;
  let configService: ConfigService;

  let mockMyposConnection = {
    manager: {
      findOne: jest.fn(),
    },
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [HttpModule, ConfigModule.forRoot()],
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
            generateBillPaymentQrCode: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(),
          },
        },
      ],
    }).compile();

    paymentsService = moduleRef.get<PaymentsService>(PaymentsService);
    promptpayService = moduleRef.get<PromptpayService>(PromptpayService);
    configService = moduleRef.get<ConfigService>(ConfigService);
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
      // console.log(qrcode);
      expect(qrcode).toBe(result);
    });
  });
  describe('generateBillPayment', () => {
    it('should return qrcode string', async () => {
      const result =
        '00020101021229370016A000000677010111011300668123456785802TH530376454044.2263045D49';

      jest.spyOn(promptpayService, 'generateBillPaymentQrCode').mockImplementation(() => result);
      jest.spyOn(configService, 'get').mockReturnValue('ACCOUNT_BILL_PAYMENT');
      const generatePromptpayBillRequest = {
        amount: '98.23',
        order_no: '1234567',
      };
      const qrcode = paymentsService.generateBillPayment(generatePromptpayBillRequest);
      // console.log(qrcode);
      expect(qrcode).toBe(result);
    });
  });
});
