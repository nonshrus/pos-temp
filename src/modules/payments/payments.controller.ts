import { Body, Controller, Post, UsePipes, ValidationPipe } from '@nestjs/common';
import { GeneratePromptpayBillRequest } from './dto/generate-promptpay-bill.request';
import { GeneratePromptpayDto } from './dto/generate-promptpay.dto';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @Post('promptpay')
  @UsePipes(new ValidationPipe({ transform: true }))
  async generateBillPayment(@Body() generatePromptpayBillRequest: GeneratePromptpayBillRequest) {
    const promptpay = await this.paymentsService.generateBillPayment(generatePromptpayBillRequest);

    return {
      success: true,
      data: {
        qrcode_string: promptpay,
      },
    };
  }

  @Post('promptpay/no-order')
  @UsePipes(new ValidationPipe({ transform: true }))
  async generateBillPaymentWithNoOrder(@Body() body: { amount: string; customer_no: string }) {
    const promptpay = await this.paymentsService.generateBillPaymentWithNoOrder(
      body.amount,
      body.customer_no
    );

    return {
      success: true,
      data: {
        qrcode_string: promptpay,
      },
    };
  }
}
