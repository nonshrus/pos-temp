import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { PromptpayService } from './services/promptpay.service';

@Module({
  providers: [PaymentsService, PromptpayService],
  exports: [PaymentsService, PromptpayService],
  controllers: [PaymentsController],
})
export class PaymentsModule {}
