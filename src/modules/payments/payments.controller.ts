import { Body, Controller, Post, UsePipes, ValidationPipe } from '@nestjs/common';
import { GeneratePromptpayDto } from './dto/generate-promptpay.dto';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @Post('promptpay')
  @UsePipes(new ValidationPipe({ transform: true }))
  generatePromptpay(@Body() generatePromptpayDto: GeneratePromptpayDto) {
    const promptpay = this.paymentsService.generatePromptpay(generatePromptpayDto);

    return {
      success: true,
      data: {
        qrcode_string: promptpay,
      },
    };
  }
}
