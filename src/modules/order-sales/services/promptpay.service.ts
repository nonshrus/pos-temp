import { Injectable, Logger } from '@nestjs/common';
import generatePayload from 'promptpay-qr';

@Injectable()
export class PromptpayService {
  private readonly logger = new Logger(PromptpayService.name);

  constructor() {}

  generateQrCode(mobileNumber: string, amount: number) {
    const payload = generatePayload(mobileNumber, { amount });

    return payload;
  }
}
