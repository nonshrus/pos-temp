import { Injectable } from '@nestjs/common';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { NotifyService } from '../notify/notify.service';
import { PaymentOrderDto } from '../payments/dto';

@Injectable()
export class SaleCheckingService {
  constructor(private readonly notifyService: NotifyService) {}

  checkPaymentAmount(order: Partial<BlHeaderEntity>) {
    const { sonetamt_cash, sonetamt_transfer, sonetamt_credit, sono, sodisc_score } = order;
    const cash = parseFloat(sonetamt_cash);
    const transfer = parseFloat(sonetamt_transfer);
    const credit = parseFloat(sonetamt_credit);

    const isZeroPay = cash === 0 || transfer === 0 || credit === 0;

    if (!isZeroPay) return false;

    const message = `{ sono: ${sono} sonetamt_cash: ${sonetamt_cash}, sonetamt_transfer: ${sonetamt_transfer}, sonetamt_credit: ${sonetamt_credit}, sodisc_score: ${sodisc_score}  }`;
    this.notifyService.send('line', message);

    return isZeroPay;
  }

  checkPaymentPayload(order: Partial<BlHeaderEntity>, payload: Partial<PaymentOrderDto>) {
    const { amount_transfer, amount_credit, cash_received, score_discount } = payload;
    const { sono, cstcode, sonetamt } = order;
    const cash = parseFloat(cash_received);
    const transfer = parseFloat(amount_transfer);
    const credit = parseFloat(amount_credit);
    const scoreDiscount = parseFloat(score_discount);

    const isZeroPay = cash === 0 && transfer === 0 && credit === 0;

    if (!isZeroPay) return false;

    const message = ` order: ${sono}, cash: ${cash}, transfer: ${transfer}, credit: ${credit}, score discount: ${scoreDiscount}, net amount: ${sonetamt}, customer: ${cstcode}`;
    this.notifyService.send('line', message);

    return isZeroPay;
  }
}
