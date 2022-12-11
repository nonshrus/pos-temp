import { PromptpayService } from './promptpay.service';

describe('PromptpayService', () => {
  let promptpayService: PromptpayService;

  beforeEach(() => {
    promptpayService = new PromptpayService();
  });

  describe('generateQrCode', () => {
    it('should return qrcode string', async () => {
      const result =
        '00020101021229370016A000000677010111011300668123456785802TH530376454044.2263045D49';
      // jest.spyOn(promptpayService, 'findAll').mockImplementation(() => result);

      expect(promptpayService.generateQrCode('0812345678', 4.22)).toBe(result);
    });
  });
});
